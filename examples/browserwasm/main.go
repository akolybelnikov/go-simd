//go:build js && wasm

package main

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"syscall/js"

	"github.com/akolybelnikov/go-simd/internal/browserbench"
)

func encode(value any) string {
	data, err := json.Marshal(value)
	if err != nil {
		return `{"error":"Could not encode browser evidence."}`
	}
	return string(data)
}
func main() {
	catalogFn := js.FuncOf(func(_ js.Value, _ []js.Value) any {
		c, err := browserbench.Describe()
		if err != nil {
			return encode(map[string]any{"error": err.Error()})
		}
		return encode(c)
	})
	runFn := js.FuncOf(func(_ js.Value, args []js.Value) any {
		if len(args) != 1 || args[0].Type() != js.TypeString {
			return encode(map[string]any{"error": "Expected a browser experiment request."})
		}
		var request browserbench.Request
		decoder := json.NewDecoder(strings.NewReader(args[0].String()))
		decoder.DisallowUnknownFields()
		err := decoder.Decode(&request)
		if err == nil {
			var extra any
			if decoder.Decode(&extra) != io.EOF {
				err = fmt.Errorf("expected one request")
			}
		}
		if err != nil {
			return encode(map[string]any{"error": "Invalid experiment: " + err.Error()})
		}
		result, err := browserbench.Run(request, browserbench.Target, func(snapshot browserbench.Result) {
			js.Global().Call("simdlabWasmProgress", encode(snapshot))
		})
		if err != nil {
			return encode(map[string]any{"error": err.Error(), "result": result})
		}
		return encode(map[string]any{"result": result})
	})
	js.Global().Set("simdlabWasmCatalog", catalogFn)
	js.Global().Set("simdlabWasmRun", runFn)
	select {}
}
