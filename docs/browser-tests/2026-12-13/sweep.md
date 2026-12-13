# SIMD Lab · browser-local addition

Harness: browser-wasm-calibrated/v2. Platform: js/wasm. go1.27.3-X:simd.
128-bit vectors; 4 float32 lanes; SIMD emulated: false.
Generated float32 arrays; two inputs plus one output. No measurement upload.

Speedup = scalar median / method median. Above 1× means less time. Time change = (method median − scalar median) / scalar median × 100%.

| Values/input | Data/input | Method | Median/batch | Observed range | Time change | Speedup |
| --- | --- | --- | --- | --- | --- | --- |
| 16 | 64 B | Ordinary loop | 26.941 ns | 21.434 ns–28.896 ns | 0% | 1× |
| 16 | 64 B | SIMD · partial-vector loads/stores | 28.753 ns | 28.276 ns–29.111 ns | +6.726% | 0.937× |
| 16 | 64 B | SIMD · full vectors + scalar tail | 37.479 ns | 37.336 ns–37.67 ns | +39.115% | 0.719× |
| 64 | 256 B | Ordinary loop | 82.684 ns | 63.61 ns–104.523 ns | 0% | 1× |
| 64 | 256 B | SIMD · partial-vector loads/stores | 74.864 ns | 74.196 ns–75.436 ns | -9.458% | 1.104× |
| 64 | 256 B | SIMD · full vectors + scalar tail | 81.062 ns | 80.49 ns–81.73 ns | -1.961% | 1.02× |
| 1024 | 4 KiB | Ordinary loop | 813.289 ns | 808.715 ns–1.596 µs | 0% | 1× |
| 1024 | 4 KiB | SIMD · partial-vector loads/stores | 932.313 ns | 926.215 ns–944.516 ns | +14.635% | 0.872× |
| 1024 | 4 KiB | SIMD · full vectors + scalar tail | 968.934 ns | 962.828 ns–978.09 ns | +19.138% | 0.839× |
| 16384 | 64 KiB | Ordinary loop | 22.363 µs | 12.817 µs–25.391 µs | 0% | 1× |
| 16384 | 64 KiB | SIMD · partial-vector loads/stores | 15.308 µs | 14.966 µs–17.31 µs | -31.55% | 1.461× |
| 16384 | 64 KiB | SIMD · full vectors + scalar tail | 14.868 µs | 14.844 µs–14.868 µs | -33.515% | 1.504× |
| 262144 | 1 MiB | Ordinary loop | 311.328 µs | 225.781 µs–406.641 µs | 0% | 1× |
| 262144 | 1 MiB | SIMD · partial-vector loads/stores | 244.532 µs | 242.578 µs–253.126 µs | -21.455% | 1.273× |
| 262144 | 1 MiB | SIMD · full vectors + scalar tail | 240.624 µs | 239.063 µs–246.483 µs | -22.71% | 1.294× |
| 1048576 | 4 MiB | Ordinary loop | 1.431 ms | 832.816 µs–1.586 ms | 0% | 1× |
| 1048576 | 4 MiB | SIMD · partial-vector loads/stores | 992.188 µs | 968.748 µs–1.184 ms | -30.677% | 1.443× |
| 1048576 | 4 MiB | SIMD · full vectors + scalar tail | 987.5 µs | 962.504 µs–1.203 ms | -31.004% | 1.449× |
| 4194304 | 16 MiB | Ordinary loop | 4.788 ms | 3.562 ms–6.337 ms | 0% | 1× |
| 4194304 | 16 MiB | SIMD · partial-vector loads/stores | 4.094 ms | 4.038 ms–4.331 ms | -14.491% | 1.169× |
| 4194304 | 16 MiB | SIMD · full vectors + scalar tail | 3.969 ms | 3.95 ms–4 ms | -17.102% | 1.206× |

## Retained repeats

### 16 values per input

192 B active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:14.234Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 21.434 ns/batch (4194304 calls, 89899776 ns elapsed); 28.896 ns/batch (4194304 calls, 121199872 ns elapsed); 28.038 ns/batch (4194304 calls, 117600000 ns elapsed); 26.941 ns/batch (4194304 calls, 112999936 ns elapsed); 25.225 ns/batch (4194304 calls, 105800192 ns elapsed)
- SIMD · partial-vector loads/stores: 28.276 ns/batch (4194304 calls, 118599936 ns elapsed); 29.111 ns/batch (4194304 calls, 122100224 ns elapsed); 28.372 ns/batch (4194304 calls, 119000064 ns elapsed); 28.801 ns/batch (4194304 calls, 120800000 ns elapsed); 28.753 ns/batch (4194304 calls, 120600320 ns elapsed)
- SIMD · full vectors + scalar tail: 37.336 ns/batch (4194304 calls, 156600064 ns elapsed); 37.527 ns/batch (4194304 calls, 157399808 ns elapsed); 37.384 ns/batch (4194304 calls, 156800256 ns elapsed); 37.479 ns/batch (4194304 calls, 157199872 ns elapsed); 37.67 ns/batch (4194304 calls, 157999872 ns elapsed)

### 64 values per input

768 B active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:15.820Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 104.523 ns/batch (1048576 calls, 109600256 ns elapsed); 67.616 ns/batch (1048576 calls, 70900224 ns elapsed); 100.517 ns/batch (1048576 calls, 105400064 ns elapsed); 82.684 ns/batch (1048576 calls, 86700032 ns elapsed); 63.61 ns/batch (1048576 calls, 66700032 ns elapsed)
- SIMD · partial-vector loads/stores: 75.436 ns/batch (1048576 calls, 79100160 ns elapsed); 75.245 ns/batch (1048576 calls, 78899968 ns elapsed); 74.673 ns/batch (1048576 calls, 78299904 ns elapsed); 74.196 ns/batch (1048576 calls, 77799936 ns elapsed); 74.864 ns/batch (1048576 calls, 78500096 ns elapsed)
- SIMD · full vectors + scalar tail: 81.73 ns/batch (1048576 calls, 85699840 ns elapsed); 81.539 ns/batch (1048576 calls, 85499904 ns elapsed); 81.062 ns/batch (1048576 calls, 84999936 ns elapsed); 80.49 ns/batch (1048576 calls, 84399872 ns elapsed); 80.585 ns/batch (1048576 calls, 84499968 ns elapsed)

### 1024 values per input

12 KiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:17.084Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 1.123 µs/batch (65536 calls, 73600256 ns elapsed); 1.596 µs/batch (65536 calls, 104600064 ns elapsed); 808.715 ns/batch (65536 calls, 52999936 ns elapsed); 813.289 ns/batch (65536 calls, 53299712 ns elapsed); 810.242 ns/batch (65536 calls, 53100032 ns elapsed)
- SIMD · partial-vector loads/stores: 944.516 ns/batch (65536 calls, 61899776 ns elapsed); 938.418 ns/batch (65536 calls, 61500160 ns elapsed); 932.313 ns/batch (65536 calls, 61100032 ns elapsed); 926.215 ns/batch (65536 calls, 60700416 ns elapsed); 927.734 ns/batch (65536 calls, 60800000 ns elapsed)
- SIMD · full vectors + scalar tail: 978.09 ns/batch (65536 calls, 64100096 ns elapsed); 968.934 ns/batch (65536 calls, 63500032 ns elapsed); 962.828 ns/batch (65536 calls, 63099904 ns elapsed); 976.563 ns/batch (65536 calls, 64000000 ns elapsed); 964.355 ns/batch (65536 calls, 63200000 ns elapsed)

### 16384 values per input

192 KiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:18.428Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 22.363 µs/batch (4096 calls, 91599872 ns elapsed); 12.842 µs/batch (4096 calls, 52600064 ns elapsed); 25.366 µs/batch (4096 calls, 103899904 ns elapsed); 12.817 µs/batch (4096 calls, 52499968 ns elapsed); 25.391 µs/batch (4096 calls, 104000000 ns elapsed)
- SIMD · partial-vector loads/stores: 15.356 µs/batch (4096 calls, 62899968 ns elapsed); 14.966 µs/batch (4096 calls, 61300224 ns elapsed); 15.21 µs/batch (4096 calls, 62300160 ns elapsed); 15.308 µs/batch (4096 calls, 62700032 ns elapsed); 17.31 µs/batch (4096 calls, 70900224 ns elapsed)
- SIMD · full vectors + scalar tail: 14.868 µs/batch (4096 calls, 60900096 ns elapsed); 14.844 µs/batch (4096 calls, 60799744 ns elapsed); 14.868 µs/batch (4096 calls, 60899840 ns elapsed); 14.844 µs/batch (4096 calls, 60800000 ns elapsed); 14.868 µs/batch (4096 calls, 60899840 ns elapsed)

### 262144 values per input

3 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:19.784Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 225.781 µs/batch (256 calls, 57799936 ns elapsed); 405.86 µs/batch (256 calls, 103900160 ns elapsed); 311.328 µs/batch (256 calls, 79699968 ns elapsed); 406.641 µs/batch (256 calls, 104100096 ns elapsed); 278.906 µs/batch (256 calls, 71399936 ns elapsed)
- SIMD · partial-vector loads/stores: 244.532 µs/batch (256 calls, 62600192 ns elapsed); 244.532 µs/batch (256 calls, 62600192 ns elapsed); 245.703 µs/batch (256 calls, 62899968 ns elapsed); 242.578 µs/batch (256 calls, 62099968 ns elapsed); 253.126 µs/batch (256 calls, 64800256 ns elapsed)
- SIMD · full vectors + scalar tail: 246.483 µs/batch (256 calls, 63099648 ns elapsed); 240.624 µs/batch (256 calls, 61599744 ns elapsed); 239.063 µs/batch (256 calls, 61200128 ns elapsed); 242.187 µs/batch (256 calls, 61999872 ns elapsed); 239.844 µs/batch (256 calls, 61400064 ns elapsed)

### 1048576 values per input

12 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:21.214Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 832.816 µs/batch (64 calls, 53300224 ns elapsed); 1.586 ms/batch (64 calls, 101499904 ns elapsed); 1.566 ms/batch (64 calls, 100199936 ns elapsed); 1.377 ms/batch (64 calls, 88100096 ns elapsed); 1.431 ms/batch (64 calls, 91600128 ns elapsed)
- SIMD · partial-vector loads/stores: 1.075 ms/batch (64 calls, 68800000 ns elapsed); 1.184 ms/batch (64 calls, 75800064 ns elapsed); 976.564 µs/batch (64 calls, 62500096 ns elapsed); 968.748 µs/batch (64 calls, 61999872 ns elapsed); 992.188 µs/batch (64 calls, 63500032 ns elapsed)
- SIMD · full vectors + scalar tail: 1.203 ms/batch (64 calls, 76999936 ns elapsed); 995.312 µs/batch (64 calls, 63699968 ns elapsed); 962.504 µs/batch (64 calls, 61600256 ns elapsed); 987.5 µs/batch (64 calls, 63200000 ns elapsed); 970.308 µs/batch (64 calls, 62099712 ns elapsed)

### 4194304 values per input

48 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:29:22.660Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 6.337 ms/batch (16 calls, 101399808 ns elapsed); 3.562 ms/batch (16 calls, 56999936 ns elapsed); 5.581 ms/batch (16 calls, 89299968 ns elapsed); 4.431 ms/batch (16 calls, 70900224 ns elapsed); 4.788 ms/batch (16 calls, 76600064 ns elapsed)
- SIMD · partial-vector loads/stores: 4.331 ms/batch (16 calls, 69299712 ns elapsed); 4.094 ms/batch (16 calls, 65500160 ns elapsed); 4.038 ms/batch (16 calls, 64600064 ns elapsed); 4.112 ms/batch (16 calls, 65799680 ns elapsed); 4.094 ms/batch (16 calls, 65500160 ns elapsed)
- SIMD · full vectors + scalar tail: 4 ms/batch (16 calls, 64000000 ns elapsed); 3.969 ms/batch (16 calls, 63500032 ns elapsed); 3.95 ms/batch (16 calls, 63200000 ns elapsed); 3.956 ms/batch (16 calls, 63300096 ns elapsed); 3.994 ms/batch (16 calls, 63899904 ns elapsed)

## Interpretation limits

- This browser-only harness is separate from native lab captures and the earlier fixed-iteration WASM prototype.
- Warmup/calibration are excluded; timed calls include Go dispatch and kernel validation. Repeated arrays may benefit from caches.
- Logical work bytes are two input reads plus an output write, not a measured DRAM-traffic count.
- Browser scheduling, coarse timers, JIT, background work and thermal state can change timings. Five repeats do not establish significance.
- SIMD processes multiple values per vector; these methods are serial and do not demonstrate multiple CPU cores.
