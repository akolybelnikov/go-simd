package browserbench

import (
	"encoding/json"
	"math"
	"simd"
	"testing"
	"time"

	"github.com/akolybelnikov/go-simd/internal/catalog"
	"github.com/akolybelnikov/go-simd/internal/catalog/kernels"
)

func TestEveryRegisteredOperationRunsAndRetainsTypedEvidence(t *testing.T) {
	c, err := Describe()
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Operations) != 23 {
		t.Fatalf("missing operations: %d", len(c.Operations))
	}
	methods := 0
	for _, op := range c.Operations {
		methods += len(op.Methods)
		t.Run(op.Group, func(t *testing.T) {
			r, err := Run(Request{Group: op.Group, Size: 17, Repeats: 1}, time.Millisecond, nil)
			if err != nil {
				t.Fatal(err)
			}
			if r.Status != "complete" || r.Completed != r.Expected || r.InputFingerprint == "" {
				t.Fatalf("incomplete run: %+v", r)
			}
			registered, _ := catalog.ByGroup(op.Group)
			if r.Descriptor.ArithmeticID != registered.ArithmeticID {
				t.Fatal("lost arithmetic identity")
			}
			work, _ := registered.LogicalBytes(17)
			if r.ActiveArrayBytes != work || r.BytesPerInput != 17*op.Inputs[0].ElementBytes {
				t.Fatal("wrong typed memory size")
			}
			for _, row := range r.Series {
				if !row.Output.FinalVerified {
					t.Fatal("final output not checked")
				}
				if row.WorkerPolicy != "serial" || len(row.Repeats) != 1 {
					t.Fatal("wrong default methods or repeats")
				}
				if registered.ScalarResult() {
					if row.Output.ScalarBits == "" || row.Output.Fold == nil {
						t.Fatal("lost scalar/fold evidence")
					}
				} else {
					count, _ := registered.OutputElements(17)
					if row.Output.SHA256 == "" || row.Output.Elements != count {
						t.Fatal("lost typed output extent/digest")
					}
				}
			}
			if _, err := json.Marshal(r); err != nil {
				t.Fatal(err)
			}
		})
	}
	if methods != 58 {
		t.Fatalf("missing methods: %d", methods)
	}
}
func TestRepeatCountsSnapshotsAndParallelOptIn(t *testing.T) {
	for _, count := range []int{1, 5, 50} {
		var first *Result
		r, err := Run(Request{Group: "addition", Size: 5, Repeats: count}, time.Millisecond, func(snapshot Result) {
			if snapshot.Completed == 1 && first == nil {
				first = &snapshot
			}
		})
		if err != nil {
			t.Fatal(err)
		}
		if first == nil || first.Completed != 1 || len(first.Series[0].Repeats) != 1 {
			t.Fatal("progress snapshot mutated or lost")
		}
		for _, row := range r.Series {
			if len(row.Repeats) != count {
				t.Fatal("repeat count ignored")
			}
		}
	}
	r, err := Run(Request{Group: "addition", Size: 5, Repeats: 1, Methods: []string{"simd-parallel-scalar-tail", "scalar"}}, time.Millisecond, nil)
	if err != nil || len(r.Series) != 2 || r.Series[0].Method != "scalar" || r.Series[1].WorkerPolicy != "per-call-gomaxprocs" {
		t.Fatalf("parallel opt-in/reference order lost: %+v %v", r, err)
	}
}
func TestInvalidRequestsRejectedBeforeExecution(t *testing.T) {
	for _, r := range []Request{
		{Group: "missing", Size: 1, Repeats: 1}, {Group: "addition", Size: 0, Repeats: 1},
		{Group: "addition", Size: MaxSize + 1, Repeats: 1}, {Group: "addition", Size: 1, Repeats: 0},
		{Group: "addition", Size: 1, Repeats: 51}, {Group: "addition", Size: 1, Repeats: 1, Methods: []string{"scalar", "missing"}},
		{Group: "addition", Size: 1, Repeats: 1, Methods: []string{"scalar", "scalar"}},
		{Group: "addition", Size: 1, Repeats: 1, Methods: []string{"simd-partial", "simd-scalar-tail"}},
	} {
		if _, err := Run(r, time.Millisecond, nil); err == nil {
			t.Fatalf("accepted invalid request: %+v", r)
		}
	}
}
func TestNonfiniteScalarEvidenceRemainsJSONSafe(t *testing.T) {
	op, _ := catalog.ByGroup("sum")
	for _, value := range []float32{float32(math.NaN()), float32(math.Inf(1)), math.Float32frombits(0x80000000)} {
		b := boundMethod{f: &fixture{op: op, scalar: value}}
		e := b.output()
		if e.ScalarBits == "" || e.ScalarValue == "" {
			t.Fatal("lost scalar representation")
		}
		if _, err := json.Marshal(e); err != nil {
			t.Fatal(err)
		}
	}
}

func TestReductionDifferencesKeepActualBitsAndFold(t *testing.T) {
	op, _ := catalog.ByGroup("sum")
	var vector simd.Float32s
	w := vector.Len()
	f, err := makeFixture(op, 8*w)
	if err != nil {
		t.Fatal(err)
	}
	clear(f.a)
	f.a[0], f.a[w], f.a[2*w] = 16777216, 1, -16777216
	bound, err := kernels.Lookup(op.ID, op.TypeID)
	if err != nil {
		t.Fatal(err)
	}
	for _, m := range bound.Implementations {
		if m.Descriptor.ID != catalog.Scalar && m.Descriptor.ID != catalog.SIMDStriped2 {
			continue
		}
		b, err := f.bind(m)
		if err != nil {
			t.Fatal(err)
		}
		if err = b.once(); err != nil {
			t.Fatal(err)
		}
		out := b.output()
		want := "0x00000000"
		if m.Descriptor.ID == catalog.SIMDStriped2 {
			want = "0x3f800000"
		}
		if out.ScalarBits != want || out.Fold == nil || out.Fold.NativeLanes.Value != w {
			t.Fatalf("lost legitimate fold difference: %+v", out)
		}
	}
}

func TestArithmeticNaNPayloadsDoNotWeakenExactCopyChecks(t *testing.T) {
	for _, group := range []string{"addition64", "copy64"} {
		op, _ := catalog.ByGroup(group)
		f, err := makeFixture(op, 1)
		if err != nil {
			t.Fatal(err)
		}
		b := boundMethod{f: f}
		f.dout[0] = math.Float64frombits(0x7ff8000000000001)
		first := b.output()
		f.dout[0] = math.Float64frombits(0x7ff8000000000002)
		second := b.output()
		if first.SHA256 == second.SHA256 {
			t.Fatal("raw NaN payload evidence lost")
		}
		if (first.consistency == second.consistency) != (group == "addition64") {
			t.Fatal("NaN equivalence does not follow operation contract")
		}
		f.dout[0] = 1
		if b.output().consistency == first.consistency {
			t.Fatal("finite output change hidden")
		}
	}
}
