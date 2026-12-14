package browserbench

import (
	"testing"
	"time"
)

func TestCompareBoundsAndTailEvidence(t *testing.T) {
	for _, size := range []int{0, MaxSize + 1} {
		if _, err := Run(Request{Group: "addition", Size: size, Repeats: Repeats}, time.Millisecond, nil); err == nil {
			t.Fatalf("accepted size %d", size)
		}
	}
	if _, err := Run(Request{Group: "addition", Size: 5, Repeats: Repeats}, 0, nil); err == nil {
		t.Fatal("accepted a zero sample target")
	}
	result, err := Run(Request{Group: "addition", Size: 5, Repeats: Repeats}, time.Millisecond, nil)
	if err != nil {
		t.Fatal(err)
	}
	if result.Size != 5 || result.BytesPerInput != 20 || result.ActiveArrayBytes != 60 || len(result.Series) != 3 {
		t.Fatalf("lost fixture/memory/method identity: %+v", result)
	}
	for _, row := range result.Series {
		if len(row.Repeats) != Repeats || row.MedianNS < 0 || row.MinNS > row.MedianNS || row.MaxNS < row.MedianNS {
			t.Fatalf("invalid retained series: %+v", row)
		}
		for _, repeat := range row.Repeats {
			if repeat.Iterations < 1 || repeat.DurationNS < 0 {
				t.Fatalf("missing measured duration/iterations: %+v", repeat)
			}
		}
	}
	if result.Series[0].MedianNS > 0 && (result.Series[0].Speedup != 1 || result.Series[0].TimeChangePct != 0) {
		t.Fatal("scalar baseline is not 1x / zero change")
	}
}

func TestCoarseTimerDoesNotBecomeAZeroCostWinner(t *testing.T) {
	rows := []Series{{Method: "Scalar", MedianNS: 100}, {Method: "SIMD", MedianNS: 0}}
	if winner := compareMedians(rows); winner != "unavailable" || rows[1].Speedup != 0 {
		t.Fatalf("invented a speedup or winner below timer precision: %s %+v", winner, rows)
	}
	rows = []Series{{Method: "Scalar", MedianNS: 0}, {Method: "SIMD", MedianNS: 100}}
	if winner := compareMedians(rows); winner != "unavailable" || rows[1].Speedup != 0 {
		t.Fatalf("compared against an unavailable baseline: %s %+v", winner, rows)
	}
}

func TestMedianRetainsRangesAndEvenSamples(t *testing.T) {
	row := Series{Repeats: []Repeat{{NSPerBatch: 20}, {NSPerBatch: 2}, {NSPerBatch: 8}, {NSPerBatch: 4}}}
	summarize(&row)
	if row.MedianNS != 6 || row.MinNS != 2 || row.MaxNS != 20 {
		t.Fatalf("unexpected summary: %+v", row)
	}
}
