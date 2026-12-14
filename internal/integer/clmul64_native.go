//go:build !wasm

package integer

import "simd"

const CarrylessPath = "sdk-even-odd/v1"

// Clmul64SIMD retains low words of both even/odd 128-bit SDK products. Scratch
// stores, extraction and output writes are deliberately inside the timed call.
func Clmul64SIMD(a, b, out []uint64) error {
	if len(a) != len(b) || len(a) != len(out) {
		return ErrLengthMismatch
	}
	var v simd.Uint64s
	w := v.Len()
	if w != 2 && w != 4 && w != 8 {
		return ErrCarrylessWidth
	}
	for i := 0; i < len(a); {
		end := i + min(w, len(a)-i)
		x, n := simd.LoadUint64sPart(a[i:end])
		y, _ := simd.LoadUint64sPart(b[i:end])
		var even, odd [8]uint64
		x.CarrylessMultiplyEven(y).StorePart(even[:w])
		x.CarrylessMultiplyOdd(y).StorePart(odd[:w])
		for j := 0; j < n; j++ {
			if j&1 == 0 {
				out[i+j] = even[j]
			} else {
				out[i+j] = odd[j-1]
			}
		}
		i += n
	}
	return nil
}
