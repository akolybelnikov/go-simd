//go:build wasm

package integer

import "simd"

const CarrylessPath = "wasm-sdk-even-lanes-workaround/v1"

// Clmul64SIMD uses the SDK's even-lane product for each input pair. Go 1.27.3's
// wasm CarrylessMultiplyOdd copies x's odd operand into y, giving x*x rather
// than x*y. Selecting both odd operands explicitly avoids that SDK defect.
// This remains SDK software carryless multiplication, not hardware CLMUL.
func Clmul64SIMD(a, b, out []uint64) error {
	if len(a) != len(b) || len(a) != len(out) {
		return ErrLengthMismatch
	}
	var vector simd.Uint64s
	if vector.Len() != 2 {
		return ErrCarrylessWidth
	}
	for i := 0; i < len(a); i += 2 {
		x, _ := simd.LoadUint64sPart(a[i:])
		y, _ := simd.LoadUint64sPart(b[i:])
		var even, odd [2]uint64
		x.CarrylessMultiplyEven(y).Store(even[:])
		if i+1 < len(a) {
			// Read both inputs before writes to preserve exact aliases.
			ax, by := [2]uint64{a[i+1], 0}, [2]uint64{b[i+1], 0}
			simd.LoadUint64s(ax[:]).CarrylessMultiplyEven(simd.LoadUint64s(by[:])).Store(odd[:])
			out[i+1] = odd[0]
		}
		out[i] = even[0]
	}
	return nil
}
