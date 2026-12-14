package integer

import (
	"errors"
)

var ErrCarrylessWidth = errors.New("unsupported carryless Uint64 width")

// Clmul64Scalar multiplies polynomials over GF(2) modulo x^64. All lengths are
// checked before writes. Exact aliases succeed; other overlap is unsupported.
func Clmul64Scalar(a, b, out []uint64) error {
	if len(a) != len(b) || len(a) != len(out) {
		return ErrLengthMismatch
	}
	for i, x := range a {
		y := b[i]
		var product uint64
		for y != 0 {
			if y&1 != 0 {
				product ^= x
			}
			x <<= 1
			y >>= 1
		}
		out[i] = product
	}
	return nil
}
