//go:build js && wasm

// browserwasm is a bounded feasibility experiment, not the native lab backend.
package main

import (
	"encoding/json"
	"fmt"
	"math"
	"runtime"
	"simd"
	"syscall/js"
	"time"

	"github.com/akolybelnikov/go-simd/internal/addition"
)

var sink float32

func main() {
	callback := js.FuncOf(func(_ js.Value, args []js.Value) any {
		size := 1024
		if len(args) > 0 {
			size = args[0].Int()
		}
		if size < 1 || size > 65536 {
			return `{"error":"Choose 1 to 65536 values."}`
		}
		a, b := make([]float32, size), make([]float32, size)
		ordinary, vectorized := make([]float32, size), make([]float32, size)
		for i := range a {
			a[i], b[i] = float32(i%17-8)/4, float32(i%13-6)/8
		}
		_ = addition.AddScalar(a, b, ordinary)
		_ = addition.AddSIMD(a, b, vectorized)
		for i := range ordinary {
			if math.Float32bits(ordinary[i]) != math.Float32bits(vectorized[i]) {
				return `{"error":"Addition output mismatch."}`
			}
		}
		type series struct {
			Method string    `json:"method"`
			NS     []float64 `json:"ns_per_batch"`
		}
		rows := []series{{Method: "Scalar"}, {Method: "SIMDPartial"}}
		methods := []func([]float32, []float32, []float32) error{addition.AddScalar, addition.AddSIMD}
		const iterations = 10000
		for repeat := 0; repeat < 3; repeat++ {
			// Alternate order to avoid giving one method every first position.
			for offset := 0; offset < 2; offset++ {
				method := (repeat + offset) % 2
				start := time.Now()
				for i := 0; i < iterations; i++ {
					_ = methods[method](a, b, vectorized)
					sink = vectorized[i%size]
				}
				rows[method].NS = append(rows[method].NS, float64(time.Since(start).Nanoseconds())/iterations)
			}
		}
		data, _ := json.Marshal(map[string]any{
			"backend": "browser-wasm-fixed-iterations/v1", "operation": "addition", "size": size,
			"iterations_per_repeat": iterations, "repeats_per_method": 3, "series": rows,
			"go_version": runtime.Version(), "platform": "js/wasm", "vector_bits": simd.VectorBitSize(),
			"simd_emulated": simd.Emulated(), "correctness": "exact output bits match for this generated fixture",
			"caveats": []string{"Measures this browser's WebAssembly runtime; do not merge with native lab captures.",
				"Fixed iterations include harness calls and an observation sink; short timings and browser scheduling can distort results.",
				"Goroutines here do not demonstrate parallel CPU-core execution. Only addition is included."},
		})
		return string(data)
	})
	js.Global().Set("simdlabWasmCompare", callback)
	fmt.Println("SIMD Lab browser prototype ready")
	select {}
}
