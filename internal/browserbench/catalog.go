// Package browserbench runs registered kernels in a bounded browser harness.
// It deliberately has a different timing identity from native captures.
package browserbench

import (
	"fmt"
	"runtime"
	"simd"
	"time"

	"github.com/akolybelnikov/go-simd/internal/catalog"
	"github.com/akolybelnikov/go-simd/internal/catalog/kernels"
	"github.com/akolybelnikov/go-simd/internal/fmacap"
	"github.com/akolybelnikov/go-simd/internal/input"
	"github.com/akolybelnikov/go-simd/internal/integer"
)

const MaxSize = 4 * 1024 * 1024
const Target = 50 * time.Millisecond
const Repeats = 5
const MaxRepeats = 50
const Protocol = 3

type Method struct {
	ID              string               `json:"id"`
	Label           string               `json:"label"`
	UsesSIMD        bool                 `json:"uses_simd"`
	WorkerPolicy    catalog.WorkerPolicy `json:"worker_policy"`
	DefaultSelected bool                 `json:"default_selected"`
}
type Value struct {
	Name         string        `json:"name"`
	Type         string        `json:"type"`
	Shape        catalog.Shape `json:"shape"`
	ElementBytes int64         `json:"element_bytes"`
}
type Operation struct {
	ID              string   `json:"id"`
	Group           string   `json:"group"`
	Title           string   `json:"title"`
	Type            string   `json:"type"`
	ArithmeticID    string   `json:"arithmetic_id"`
	Expression      string   `json:"expression"`
	NumericalPolicy string   `json:"numerical_policy"`
	Parameters      string   `json:"parameters"`
	Generator       string   `json:"generator"`
	Reference       string   `json:"reference"`
	Inputs          []Value  `json:"inputs"`
	Output          Value    `json:"output"`
	Methods         []Method `json:"methods"`
}
type Runtime struct {
	GoVersion         string `json:"go_version"`
	Platform          string `json:"platform"`
	VectorBits        int    `json:"vector_bits"`
	Lanes             int    `json:"lanes"`
	Emulated          bool   `json:"simd_emulated"`
	GOMAXPROCS        int    `json:"gomaxprocs"`
	FMAPath           string `json:"fma_path"`
	CarrylessHardware bool   `json:"carryless_hardware"`
	CarrylessPath     string `json:"carryless_path"`
}
type Catalog struct {
	Protocol       int         `json:"protocol"`
	Operations     []Operation `json:"operations"`
	MaxSize        int         `json:"max_size"`
	MaxRepeats     int         `json:"max_repeats"`
	DefaultRepeats int         `json:"default_repeats"`
	TargetMS       int64       `json:"target_ms"`
}

func runtimeFor(typeID string) Runtime {
	var f32 simd.Float32s
	lanes := f32.Len()
	switch typeID {
	case catalog.Float64:
		var v simd.Float64s
		lanes = v.Len()
	case catalog.Uint8:
		var v simd.Uint8s
		lanes = v.Len()
	case catalog.Uint64:
		var v simd.Uint64s
		lanes = v.Len()
	}
	return Runtime{runtime.Version(), runtime.GOOS + "/" + runtime.GOARCH, simd.VectorBitSize(), lanes, simd.Emulated(), runtime.GOMAXPROCS(0), fmacap.Path(), simd.HasHardwareCarrylessMultiply(), integer.CarrylessPath}
}
func describeValue(v catalog.Value) Value { return Value{v.Name, v.TypeID, v.Shape, v.ElementBytes} }
func describe(op catalog.Operation) Operation {
	o := input.DefaultOptions()
	d := Operation{ID: op.ID, Group: op.Group, Title: op.Title, Type: op.TypeID, ArithmeticID: op.ArithmeticID, Expression: op.Expression, NumericalPolicy: op.NumericalPolicy, Parameters: o.Identity(op), Generator: o.Generator(op), Reference: op.ReferenceVariantID, Output: describeValue(op.Output)}
	for _, v := range op.Inputs {
		d.Inputs = append(d.Inputs, describeValue(v))
	}
	for _, m := range op.Variants {
		d.Methods = append(d.Methods, Method{m.ID, m.Label, m.UsesSIMD, m.Workers, m.Workers == catalog.Serial})
	}
	return d
}
func Describe() (Catalog, error) {
	c := Catalog{Protocol: Protocol, MaxSize: MaxSize, MaxRepeats: MaxRepeats, DefaultRepeats: Repeats, TargetMS: Target.Milliseconds()}
	for _, op := range catalog.All() {
		if _, err := kernels.Lookup(op.ID, op.TypeID); err != nil {
			return Catalog{}, err
		}
		c.Operations = append(c.Operations, describe(op))
	}
	return c, nil
}

type Request struct {
	Group   string   `json:"group"`
	Size    int      `json:"size"`
	Repeats int      `json:"repeats"`
	Methods []string `json:"methods"`
}

func resolve(r Request) (catalog.Operation, []kernels.Implementation, error) {
	op, ok := catalog.ByGroup(r.Group)
	if !ok {
		return op, nil, fmt.Errorf("unknown operation group %q", r.Group)
	}
	if r.Size < 1 || r.Size > MaxSize {
		return op, nil, fmt.Errorf("choose 1 to %d values per input", MaxSize)
	}
	if r.Repeats < 1 || r.Repeats > MaxRepeats {
		return op, nil, fmt.Errorf("choose 1 to %d repeats per method", MaxRepeats)
	}
	bound, err := kernels.Lookup(op.ID, op.TypeID)
	if err != nil {
		return op, nil, err
	}
	wanted := map[string]bool{}
	if len(r.Methods) == 0 {
		for _, m := range bound.Implementations {
			if m.Descriptor.Workers == catalog.Serial {
				wanted[m.Descriptor.ID] = true
			}
		}
	} else {
		for _, id := range r.Methods {
			if wanted[id] {
				return op, nil, fmt.Errorf("duplicate method %q", id)
			}
			wanted[id] = true
		}
	}
	if !wanted[op.ReferenceVariantID] || len(wanted) < 2 {
		return op, nil, fmt.Errorf("select the reference and at least one comparison method")
	}
	var selected []kernels.Implementation
	for _, m := range bound.Implementations {
		if wanted[m.Descriptor.ID] && m.Descriptor.ID == op.ReferenceVariantID {
			selected = append(selected, m)
		}
	}
	for _, m := range bound.Implementations {
		if wanted[m.Descriptor.ID] && m.Descriptor.ID != op.ReferenceVariantID {
			selected = append(selected, m)
		}
	}
	if len(selected) != len(wanted) {
		return op, nil, fmt.Errorf("method unavailable for %s", r.Group)
	}
	return op, selected, nil
}
