//go:build js && wasm

// browserwasm hosts the bounded browser-only experiment in a Web Worker.
package main

import (
	"encoding/json"
	"math"
	"syscall/js"

	"github.com/akolybelnikov/go-simd/internal/browserbench"
)

func main() {
	callback := js.FuncOf(func(_ js.Value, args []js.Value) any {
		if len(args) != 1 || args[0].Type() != js.TypeNumber {
			return `{"error":"Choose a whole number of values."}`
		}
		value := args[0].Float()
		if math.IsNaN(value) || math.IsInf(value, 0) || math.Trunc(value) != value || value < 1 || value > browserbench.MaxSize {
			return `{"error":"Choose 1 to 4194304 whole values."}`
		}
		result, err := browserbench.Compare(int(value), browserbench.Target)
		if err != nil {
			data, _ := json.Marshal(map[string]string{"error": err.Error()})
			return string(data)
		}
		data, _ := json.Marshal(result)
		return string(data)
	})
	js.Global().Set("simdlabWasmCompare", callback)
	select {}
}
