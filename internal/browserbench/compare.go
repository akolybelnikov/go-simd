package browserbench

import (
	"fmt"
	"runtime"
	"slices"
	"time"
)

type Repeat struct {
	Iterations int     `json:"iterations"`
	DurationNS int64   `json:"duration_ns"`
	NSPerBatch float64 `json:"ns_per_batch"`
}
type Series struct {
	Method        string   `json:"method"`
	Label         string   `json:"label"`
	Repeats       []Repeat `json:"repeats"`
	Measured      bool     `json:"measured"`
	MedianNS      float64  `json:"median_ns"`
	MinNS         float64  `json:"min_ns"`
	MaxNS         float64  `json:"max_ns"`
	TimeChangePct float64  `json:"time_change_percent"`
	Speedup       float64  `json:"speedup_vs_scalar"`
	Output        Output   `json:"output"`
	OutputCheck   string   `json:"output_check"`
	WorkerPolicy  string   `json:"worker_policy"`
}
type Result struct {
	Runtime
	Backend          string    `json:"backend"`
	Operation        string    `json:"operation"`
	Descriptor       Operation `json:"descriptor"`
	Size             int       `json:"size"`
	BytesPerInput    int64     `json:"bytes_per_input"`
	ActiveArrayBytes int64     `json:"active_array_bytes"`
	LogicalWorkBytes int64     `json:"logical_work_bytes_per_call"`
	InputFingerprint string    `json:"input_fingerprint"`
	TargetMS         int64     `json:"target_ms_per_repeat"`
	RepeatCount      int       `json:"repeats_per_method"`
	Completed        int       `json:"completed_measurements"`
	Expected         int       `json:"expected_measurements"`
	Status           string    `json:"status"`
	Phase            string    `json:"phase"`
	CurrentMethod    string    `json:"current_method"`
	Correctness      string    `json:"correctness"`
	Winner           string    `json:"lowest_median_method"`
	Series           []Series  `json:"series"`
	Caveats          []string  `json:"caveats"`
}

// Run prepares one operation/size. Progress snapshots retain completed samples
// outside the timed region, allowing worker termination without losing them.
func Run(request Request, target time.Duration, observe func(Result)) (r Result, err error) {
	op, methods, err := resolve(request)
	if err != nil {
		return r, err
	}
	if target < time.Millisecond || target > 100*time.Millisecond {
		return r, fmt.Errorf("sample target must be between 1 and 100 ms")
	}
	work, err := op.LogicalBytes(request.Size)
	if err != nil {
		return r, err
	}
	r = Result{Runtime: runtimeFor(op.TypeID), Backend: "browser-wasm-calibrated/v3", Operation: op.Group, Descriptor: describe(op), Size: request.Size, BytesPerInput: int64(request.Size) * op.Inputs[0].ElementBytes, ActiveArrayBytes: work, LogicalWorkBytes: work, TargetMS: target.Milliseconds(), RepeatCount: request.Repeats, Expected: len(methods) * request.Repeats, Status: "running", Phase: "preflight", Correctness: "Kernel preflight and output evidence; exact-contract outputs checked against reference. Reduction fold differences are retained.", Caveats: []string{
		"Browser harness v3 uses registered fixtures and bindings; do not merge these timings with native captures or older browser harnesses.",
		"Allocation, input/output hashing, warmup, calibration and progress messages are outside timing. Timed calls include dispatch, validation and kernel work.",
		"Logical bytes are effective input/output accounting, not measured DRAM traffic. Workspace, runtime and retained browser results add memory overhead.",
		"Browser scheduling, JIT, timers, thermal state and repeated-array reuse affect timings. Repeats within one run do not establish significance.",
		"Zero elapsed duration means below timer precision, not free work. A zero median has no speedup or lowest-median ranking.",
		"Arithmetic consistency checks allow unspecified NaN payloads; actual output bits/digests are retained. Exact copies and bit-preserving operations still require exact bits.",
		"This WebAssembly runner uses one worker; goroutine-based methods do not establish native multicore scaling. FMA/carryless paths may use software.",
	}}
	if request.Repeats < 3 {
		r.Caveats = append(r.Caveats, "Fewer than three repeats: variability information is especially limited.")
	}
	defer func() {
		if err != nil {
			r.Status = "failed"
		}
	}()
	f, err := makeFixture(op, request.Size)
	if err != nil {
		return r, err
	}
	r.InputFingerprint = f.fingerprint
	bound := make([]boundMethod, len(methods))
	for i, m := range methods {
		b, e := f.bind(m)
		if e != nil {
			return r, e
		}
		bound[i] = b
		if e = b.once(); e != nil {
			return r, e
		}
		evidence := b.output()
		check := "output matches reference on this generated fixture"
		if i > 0 && evidence.SHA256 != r.Series[0].Output.SHA256 {
			check = "output differs from reference; consult the numerical policy"
		}
		if op.ScalarResult() {
			check = "actual scalar bits and method-specific reduction fold retained"
		}
		if i > 0 && exactReference(op) && evidence.consistency != r.Series[0].Output.consistency {
			return r, fmt.Errorf("%s output failed exact reference check", m.Descriptor.ID)
		}
		r.Series = append(r.Series, Series{Method: m.Descriptor.ID, Label: m.Descriptor.Label, Repeats: []Repeat{}, Output: evidence, OutputCheck: check, WorkerPolicy: string(m.Descriptor.Workers)})
		for warm := 0; warm < 3; warm++ {
			if e = b.once(); e != nil {
				return r, e
			}
		}
	}
	// This explicit collection and the fixtures are outside all samples.
	runtime.GC()
	publish := func() {
		if observe != nil {
			snapshot := r
			snapshot.Series = slices.Clone(r.Series)
			for i := range snapshot.Series {
				snapshot.Series[i].Repeats = slices.Clone(r.Series[i].Repeats)
			}
			observe(snapshot)
		}
	}
	iterations := make([]int, len(bound))
	r.Phase = "calibrating"
	for i, b := range bound {
		r.CurrentMethod = r.Series[i].Label
		publish()
		iterations[i] = 1
		for {
			sample, e := measure(b, iterations[i])
			if e != nil {
				return r, e
			}
			if sample.DurationNS >= target.Nanoseconds() || iterations[i] >= 1<<22 {
				break
			}
			iterations[i] = min(iterations[i]*4, 1<<22)
		}
	}
	r.Phase = "measuring"
	for repeat := 0; repeat < request.Repeats; repeat++ {
		for offset := range bound {
			i := (repeat + offset) % len(bound)
			r.CurrentMethod = r.Series[i].Label
			sample, e := measure(bound[i], iterations[i])
			if e != nil {
				return r, e
			}
			row := &r.Series[i]
			row.Repeats = append(row.Repeats, sample)
			summarize(row)
			r.Completed++
			if repeat == request.Repeats-1 {
				last := bound[i].output()
				if last.consistency != row.Output.consistency {
					return r, fmt.Errorf("%s output changed during repeated calls", row.Method)
				}
				last.FinalVerified = true
				row.Output = last
			}
			r.Winner = compareMedians(r.Series)
			publish()
		}
	}
	r.Status = "complete"
	r.Phase = "complete"
	r.CurrentMethod = ""
	return r, nil
}
func measure(b boundMethod, n int) (Repeat, error) {
	var value float32
	var err error
	start := time.Now()
	switch {
	case b.checked != nil:
		for i := 0; i < n; i++ {
			value, err = b.checked()
			if err != nil {
				break
			}
		}
	case b.reduce != nil:
		for i := 0; i < n; i++ {
			value = b.reduce()
		}
	default:
		for i := 0; i < n; i++ {
			err = b.run()
			if err != nil {
				break
			}
		}
	}
	elapsed := time.Since(start).Nanoseconds()
	if err != nil {
		return Repeat{}, err
	}
	if b.reduce != nil || b.checked != nil {
		b.f.scalar = value
	}
	runtime.KeepAlive(b.f)
	return Repeat{n, elapsed, float64(elapsed) / float64(n)}, nil
}

func compareMedians(rows []Series) string {
	baseline, lowest := rows[0].MedianNS, rows[0].MedianNS
	winner := rows[0].Method
	available := true
	for i := range rows {
		rows[i].Speedup, rows[i].TimeChangePct = 0, 0
		if rows[i].MedianNS <= 0 {
			available = false
		}
		if rows[i].MedianNS < lowest {
			lowest, winner = rows[i].MedianNS, rows[i].Method
		}
		if baseline > 0 && rows[i].MedianNS > 0 {
			rows[i].TimeChangePct = (rows[i].MedianNS - baseline) / baseline * 100
			rows[i].Speedup = baseline / rows[i].MedianNS
		}
	}
	if !available {
		return "unavailable"
	}
	return winner
}
func summarize(row *Series) {
	values := make([]float64, len(row.Repeats))
	for i, s := range row.Repeats {
		values[i] = s.NSPerBatch
	}
	slices.Sort(values)
	row.Measured = len(values) > 0
	if !row.Measured {
		return
	}
	row.MinNS, row.MaxNS = values[0], values[len(values)-1]
	row.MedianNS = values[len(values)/2]
	if len(values)%2 == 0 {
		row.MedianNS = values[len(values)/2-1]/2 + row.MedianNS/2
	}
}
