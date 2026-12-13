// Package browserbench implements the bounded browser-only addition experiment.
// Its harness identity is intentionally separate from native lab captures.
package browserbench

import (
	"fmt"
	"math"
	"runtime"
	"simd"
	"slices"
	"time"

	"github.com/akolybelnikov/go-simd/internal/addition"
)

const MaxSize = 4 * 1024 * 1024
const Target = 50 * time.Millisecond
const Repeats = 5

var sink float32

type Repeat struct {
	Iterations int     `json:"iterations"`
	DurationNS int64   `json:"duration_ns"`
	NSPerBatch float64 `json:"ns_per_batch"`
}

type Series struct {
	Method        string   `json:"method"`
	Label         string   `json:"label"`
	Repeats       []Repeat `json:"repeats"`
	MedianNS      float64  `json:"median_ns"`
	MinNS         float64  `json:"min_ns"`
	MaxNS         float64  `json:"max_ns"`
	TimeChangePct float64  `json:"time_change_percent"`
	Speedup       float64  `json:"speedup_vs_scalar"`
}

type Result struct {
	Backend          string   `json:"backend"`
	Operation        string   `json:"operation"`
	Size             int      `json:"size"`
	BytesPerInput    int      `json:"bytes_per_input"`
	ActiveArrayBytes int      `json:"active_array_bytes"`
	LogicalWorkBytes int      `json:"logical_work_bytes_per_call"`
	TargetMS         int64    `json:"target_ms_per_repeat"`
	RepeatCount      int      `json:"repeats_per_method"`
	GoVersion        string   `json:"go_version"`
	Platform         string   `json:"platform"`
	VectorBits       int      `json:"vector_bits"`
	Lanes            int      `json:"float32_lanes"`
	Emulated         bool     `json:"simd_emulated"`
	Correctness      string   `json:"correctness"`
	Winner           string   `json:"lowest_median_method"`
	Series           []Series `json:"series"`
	Caveats          []string `json:"caveats"`
}

// Compare validates and warms every method before calibration. The target is
// bounded; calibration caps iterations, and worker termination supplies cancel.
func Compare(size int, target time.Duration) (Result, error) {
	if size < 1 || size > MaxSize {
		return Result{}, fmt.Errorf("choose 1 to %d values per input array", MaxSize)
	}
	if target < time.Millisecond || target > 100*time.Millisecond {
		return Result{}, fmt.Errorf("sample target must be between 1 and 100 ms")
	}
	a, b, out := make([]float32, size), make([]float32, size), make([]float32, size)
	for i := range a {
		a[i], b[i] = float32(i%17-8)/4, float32(i%13-6)/8
	}
	methods := []func([]float32, []float32, []float32) error{
		addition.AddScalar, addition.AddSIMD, addition.AddSIMDVectorTail,
	}
	rows := []Series{
		{Method: "Scalar", Label: "Ordinary loop"},
		{Method: "SIMDPartial", Label: "SIMD · partial-vector loads/stores"},
		{Method: "SIMDTail", Label: "SIMD · full vectors + scalar tail"},
	}
	for _, method := range methods {
		if err := method(a, b, out); err != nil {
			return Result{}, err
		}
		for i, value := range out {
			if math.Float32bits(value) != math.Float32bits(a[i]+b[i]) {
				return Result{}, fmt.Errorf("addition output mismatch at value %d", i)
			}
		}
		for i := 0; i < 3; i++ {
			_ = method(a, b, out)
		}
	}
	// Fixture allocation, correctness checks and this collection are not timed.
	runtime.GC()
	measure := func(method int, iterations int) Repeat {
		fn := methods[method]
		start := time.Now()
		for i := 0; i < iterations; i++ {
			_ = fn(a, b, out)
		}
		elapsed := time.Since(start).Nanoseconds()
		// Observe outside timing, avoiding the old per-call modulo and sink write.
		sink = out[len(out)-1]
		return Repeat{iterations, elapsed, float64(elapsed) / float64(iterations)}
	}
	iterations := make([]int, len(methods))
	for method := range methods {
		iterations[method] = 1
		for {
			sample := measure(method, iterations[method])
			if sample.DurationNS >= target.Nanoseconds() || iterations[method] >= 1<<22 {
				break
			}
			iterations[method] = min(iterations[method]*4, 1<<22)
		}
	}
	for repeat := 0; repeat < Repeats; repeat++ {
		// Rotate the first method instead of always running scalar first.
		for offset := range methods {
			method := (repeat + offset) % len(methods)
			rows[method].Repeats = append(rows[method].Repeats, measure(method, iterations[method]))
		}
	}
	for i := range rows {
		summarize(&rows[i])
	}
	winner := compareMedians(rows)
	var vector simd.Float32s
	return Result{
		Backend: "browser-wasm-calibrated/v2", Operation: "addition", Size: size,
		BytesPerInput: 4 * size, ActiveArrayBytes: 12 * size, LogicalWorkBytes: 12 * size,
		TargetMS: target.Milliseconds(), RepeatCount: Repeats, GoVersion: runtime.Version(),
		Platform: runtime.GOOS + "/" + runtime.GOARCH, VectorBits: simd.VectorBitSize(),
		Lanes: vector.Len(), Emulated: simd.Emulated(), Winner: winner, Series: rows,
		Correctness: "Exact output bits checked for all three methods on this generated fixture before timing.",
		Caveats: []string{
			"This browser-only harness is separate from native lab captures and the earlier fixed-iteration WASM prototype.",
			"Warmup/calibration are excluded; timed calls include Go dispatch and kernel validation. Repeated arrays may benefit from caches.",
			"Logical work bytes are two input reads plus an output write, not a measured DRAM-traffic count.",
			"Browser scheduling, coarse timers, JIT, background work and thermal state can change timings. Five repeats do not establish significance.",
			"A zero elapsed duration means below timer precision, not free work. A zero median has no speedup or lowest-median ranking.",
			"SIMD processes multiple values per vector; these methods are serial and do not demonstrate multiple CPU cores.",
		},
	}, nil
}

func compareMedians(rows []Series) string {
	baseline, lowest := rows[0].MedianNS, rows[0].MedianNS
	winner := rows[0].Method
	available := true
	for i := range rows {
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
	for i, repeat := range row.Repeats {
		values[i] = repeat.NSPerBatch
	}
	slices.Sort(values)
	row.MinNS, row.MaxNS = values[0], values[len(values)-1]
	row.MedianNS = values[len(values)/2]
	if len(values)%2 == 0 {
		row.MedianNS = values[len(values)/2-1]/2 + row.MedianNS/2
	}
}
