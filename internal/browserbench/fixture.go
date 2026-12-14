package browserbench

import (
	"crypto/sha256"
	"encoding/binary"
	"fmt"
	"math"
	"strconv"

	"github.com/akolybelnikov/go-simd/internal/catalog"
	"github.com/akolybelnikov/go-simd/internal/catalog/kernels"
	"github.com/akolybelnikov/go-simd/internal/input"
	"github.com/akolybelnikov/go-simd/internal/result"
)

type Output struct {
	consistency   string
	FinalVerified bool                 `json:"final_verified"`
	Elements      int                  `json:"elements"`
	SHA256        string               `json:"sha256,omitempty"`
	ScalarBits    string               `json:"scalar_bits,omitempty"`
	ScalarValue   string               `json:"scalar_value,omitempty"`
	Fold          *result.FoldIdentity `json:"fold,omitempty"`
}
type fixture struct {
	op           catalog.Operation
	a, b, c, out []float32
	da, db, dout []float64
	wa, wb, wout []uint64
	ba, bb, bout []uint8
	scalar       float32
	fingerprint  string
}
type boundMethod struct {
	run     func() error
	reduce  func() float32
	checked func() (float32, error)
	f       *fixture
	fold    *result.FoldIdentity
}

func makeFixture(op catalog.Operation, n int) (*fixture, error) {
	f := &fixture{op: op}
	o := input.DefaultOptions()
	if err := o.ValidateFor(op); err != nil {
		return nil, err
	}
	switch op.ID {
	case catalog.Clmul64:
		f.wa, f.wb, f.wout = input.MakeClmul64(n)
		f.fingerprint = input.FingerprintUint64(f.wa, f.wb)
	case catalog.SaturatingAdd8:
		f.ba, f.bb, f.bout = input.MakeSaturatingAdd8(n)
		f.fingerprint = input.FingerprintUint8(f.ba, f.bb)
	case catalog.Copy64:
		f.da, f.dout = input.MakeCopy64(n)
		f.fingerprint = input.FingerprintFloat64(f.da, nil)
	case catalog.Add64:
		f.da, f.db, f.dout = input.MakeAddition64(n)
		f.fingerprint = input.FingerprintFloat64(f.da, f.db)
	case catalog.MulAdd:
		f.a, f.b, f.c, f.out = input.MakeMulAdd(n, o)
		f.fingerprint = input.FingerprintTernaryFloat32(f.a, f.b, f.c)
	default:
		f.a, f.b, f.out = input.MakeForOperation(op, n, o)
		f.fingerprint = input.FingerprintFloat32(f.a, f.b)
		if op.ByteResult() {
			count, err := op.OutputElements(n)
			if err != nil {
				return nil, err
			}
			f.bout = make([]byte, count)
		}
	}
	return f, nil
}
func (f *fixture) bind(m kernels.Implementation) (boundMethod, error) {
	b := boundMethod{f: f}
	o := input.DefaultOptions()
	switch {
	case m.BindUint64 != nil:
		b.run = m.BindUint64(f.wa, f.wb, f.wout)
	case m.BindByteArrays != nil:
		b.run = m.BindByteArrays(f.ba, f.bb, f.bout)
	case m.BindUnaryFloat64 != nil:
		b.run = m.BindUnaryFloat64(f.da, f.dout)
	case m.BindFloat64 != nil:
		b.run = m.BindFloat64(f.da, f.db, f.dout)
	case m.BindTernary != nil:
		b.run = m.BindTernary(f.a, f.b, f.c, f.out)
	case m.BindUnary != nil:
		b.run = m.BindUnary(f.a, f.out)
	case m.BindUint8 != nil:
		b.run = m.BindUint8(f.a, f.bout, o)
	case m.BindCheckedScalar != nil:
		b.checked = m.BindCheckedScalar(f.a, f.b)
	case m.BindScalar != nil:
		b.reduce = m.BindScalar(f.a)
	case m.BindConfigured != nil:
		b.run = m.BindConfigured(f.a, f.b, f.out, o)
	case m.Bind != nil:
		b.run = m.Bind(f.a, f.b, f.out)
	default:
		return b, fmt.Errorf("missing browser binding for %s/%s", f.op.Group, m.Descriptor.ID)
	}
	if f.op.ScalarResult() {
		fold, err := result.ReductionFold(f.op.ID, m.Descriptor.ID, runtimeFor(f.op.TypeID).Lanes)
		if err != nil {
			return b, err
		}
		b.fold = &fold
	}
	return b, nil
}
func (b boundMethod) once() error {
	if b.checked != nil {
		v, e := b.checked()
		b.f.scalar = v
		return e
	}
	if b.reduce != nil {
		b.f.scalar = b.reduce()
		return nil
	}
	return b.run()
}
func (b boundMethod) output() Output {
	f := b.f
	if f.op.ScalarResult() {
		bits := math.Float32bits(f.scalar)
		canonical := bits
		if math.IsNaN(float64(f.scalar)) {
			canonical = 0x7fc00000
		}
		return Output{consistency: fmt.Sprintf("%08x", canonical), Elements: 1, ScalarBits: fmt.Sprintf("0x%08x", bits), ScalarValue: strconv.FormatFloat(float64(f.scalar), 'g', -1, 32), Fold: b.fold}
	}
	o := Output{}
	switch {
	case f.dout != nil:
		o.Elements = len(f.dout)
		o.SHA256 = input.FingerprintFloat64(f.dout, nil)
	case f.wout != nil:
		o.Elements = len(f.wout)
		o.SHA256 = input.FingerprintUint64(f.wout, nil)
	case f.bout != nil:
		o.Elements = len(f.bout)
		hash := sha256.Sum256(f.bout)
		o.SHA256 = fmt.Sprintf("%x", hash)
	default:
		o.Elements = len(f.out)
		o.SHA256 = input.FingerprintFloat32(f.out, nil)
	}
	o.consistency = o.SHA256
	// Arithmetic NaN payloads are unspecified, while copies/raw-word operations
	// and bit-preserving selections must keep every input bit unchanged.
	if !exactReference(f.op) || f.op.ID == catalog.Sum8 {
		if f.dout != nil {
			o.consistency = normalizedDigest(len(f.dout), 8, func(i int) uint64 {
				v := math.Float64bits(f.dout[i])
				if v&0x7ff0000000000000 == 0x7ff0000000000000 && v&0x000fffffffffffff != 0 {
					return 0x7ff8000000000000
				}
				return v
			})
		}
		if f.out != nil {
			o.consistency = normalizedDigest(len(f.out), 4, func(i int) uint64 {
				v := math.Float32bits(f.out[i])
				if v&0x7f800000 == 0x7f800000 && v&0x007fffff != 0 {
					return 0x7fc00000
				}
				return uint64(v)
			})
		}
	}
	return o
}
func normalizedDigest(n, width int, bits func(int) uint64) string {
	h := sha256.New()
	var block [4096]byte
	for start := 0; start < n; {
		count := min(n-start, len(block)/width)
		for i := 0; i < count; i++ {
			if width == 4 {
				binary.LittleEndian.PutUint32(block[i*width:], uint32(bits(start+i)))
			} else {
				binary.LittleEndian.PutUint64(block[i*width:], bits(start+i))
			}
		}
		h.Write(block[:count*width])
		start += count
	}
	return fmt.Sprintf("%x", h.Sum(nil))
}
func exactReference(op catalog.Operation) bool {
	switch op.ID {
	case catalog.Copy, catalog.Copy64, catalog.BitRoundTrip, catalog.XorBits, catalog.Clmul64, catalog.SaturatingAdd8, catalog.PredicateGT, catalog.PredicateGTPacked, catalog.Sum8, catalog.Clamp, catalog.ThresholdZero, catalog.SelectGT, catalog.RangeZero:
		return true
	}
	return false
}
