# SIMD Lab · browser-local addition

Harness: browser-wasm-calibrated/v2. Platform: js/wasm. go1.27.3-X:simd.
128-bit vectors; 4 float32 lanes; SIMD emulated: false.
Generated float32 arrays; two inputs plus one output. No measurement upload.

Speedup = scalar median / method median. Above 1× means less time. Time change = (method median − scalar median) / scalar median × 100%.

| Values/input | Data/input | Method | Median/batch | Observed range | Time change | Speedup |
| --- | --- | --- | --- | --- | --- | --- |
| 16 | 64 B | Ordinary loop | 24.247 ns | 22.364 ns–28.753 ns | 0% | 1× |
| 16 | 64 B | SIMD · partial-vector loads/stores | 28.658 ns | 28.348 ns–28.849 ns | +18.191% | 0.846× |
| 16 | 64 B | SIMD · full vectors + scalar tail | 37.575 ns | 37.098 ns–38.123 ns | +54.966% | 0.645× |
| 64 | 256 B | Ordinary loop | 78.773 ns | 60.272 ns–107.002 ns | 0% | 1× |
| 64 | 256 B | SIMD · partial-vector loads/stores | 76.198 ns | 75.149 ns–77.629 ns | -3.269% | 1.034× |
| 64 | 256 B | SIMD · full vectors + scalar tail | 80.681 ns | 80.109 ns–80.967 ns | +2.421% | 0.976× |
| 1024 | 4 KiB | Ordinary loop | 1.36 µs | 892.641 ns–1.602 µs | 0% | 1× |
| 1024 | 4 KiB | SIMD · partial-vector loads/stores | 962.828 ns | 953.676 ns–1.039 µs | -29.181% | 1.412× |
| 1024 | 4 KiB | SIMD · full vectors + scalar tail | 953.676 ns | 952.148 ns–968.934 ns | -29.854% | 1.426× |
| 16384 | 64 KiB | Ordinary loop | 23.193 µs | 17.188 µs–25.732 µs | 0% | 1× |
| 16384 | 64 KiB | SIMD · partial-vector loads/stores | 15.283 µs | 15.088 µs–15.503 µs | -34.105% | 1.518× |
| 16384 | 64 KiB | SIMD · full vectors + scalar tail | 14.893 µs | 14.844 µs–15.357 µs | -35.79% | 1.557× |
| 262144 | 1 MiB | Ordinary loop | 296.875 µs | 208.203 µs–405.079 µs | 0% | 1× |
| 262144 | 1 MiB | SIMD · partial-vector loads/stores | 244.14 µs | 242.187 µs–249.218 µs | -17.763% | 1.216× |
| 262144 | 1 MiB | SIMD · full vectors + scalar tail | 242.187 µs | 239.062 µs–247.266 µs | -18.421% | 1.226× |
| 1048576 | 4 MiB | Ordinary loop | 1.606 ms | 1.412 ms–1.628 ms | 0% | 1× |
| 1048576 | 4 MiB | SIMD · partial-vector loads/stores | 995.312 µs | 990.624 µs–1.013 ms | -38.035% | 1.614× |
| 1048576 | 4 MiB | SIMD · full vectors + scalar tail | 968.752 µs | 964.06 µs–996.876 µs | -39.689% | 1.658× |
| 4194304 | 16 MiB | Ordinary loop | 4.4 ms | 3.95 ms–5.719 ms | 0% | 1× |
| 4194304 | 16 MiB | SIMD · partial-vector loads/stores | 4.256 ms | 4.075 ms–4.644 ms | -3.267% | 1.034× |
| 4194304 | 16 MiB | SIMD · full vectors + scalar tail | 3.994 ms | 3.956 ms–4.062 ms | -9.233% | 1.102× |

## Retained repeats

### 16 values per input

192 B active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:48.061Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 22.364 ns/batch (4194304 calls, 93799936 ns elapsed); 24.247 ns/batch (4194304 calls, 101699840 ns elapsed); 28.753 ns/batch (4194304 calls, 120600064 ns elapsed); 22.674 ns/batch (4194304 calls, 95099904 ns elapsed); 26.107 ns/batch (4194304 calls, 109499904 ns elapsed)
- SIMD · partial-vector loads/stores: 28.706 ns/batch (4194304 calls, 120399872 ns elapsed); 28.658 ns/batch (4194304 calls, 120199936 ns elapsed); 28.419 ns/batch (4194304 calls, 119200000 ns elapsed); 28.849 ns/batch (4194304 calls, 121000192 ns elapsed); 28.348 ns/batch (4194304 calls, 118899968 ns elapsed)
- SIMD · full vectors + scalar tail: 37.098 ns/batch (4194304 calls, 155600128 ns elapsed); 37.718 ns/batch (4194304 calls, 158200320 ns elapsed); 37.575 ns/batch (4194304 calls, 157600256 ns elapsed); 37.265 ns/batch (4194304 calls, 156300032 ns elapsed); 38.123 ns/batch (4194304 calls, 159900160 ns elapsed)

### 64 values per input

768 B active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:49.651Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 107.002 ns/batch (1048576 calls, 112200192 ns elapsed); 60.558 ns/batch (1048576 calls, 63500032 ns elapsed); 60.272 ns/batch (1048576 calls, 63200256 ns elapsed); 89.073 ns/batch (1048576 calls, 93400064 ns elapsed); 78.773 ns/batch (1048576 calls, 82599936 ns elapsed)
- SIMD · partial-vector loads/stores: 76.198 ns/batch (1048576 calls, 79899904 ns elapsed); 75.149 ns/batch (1048576 calls, 78799872 ns elapsed); 77.152 ns/batch (1048576 calls, 80900096 ns elapsed); 77.629 ns/batch (1048576 calls, 81399808 ns elapsed); 75.531 ns/batch (1048576 calls, 79200000 ns elapsed)
- SIMD · full vectors + scalar tail: 80.967 ns/batch (1048576 calls, 84900096 ns elapsed); 80.681 ns/batch (1048576 calls, 84599808 ns elapsed); 80.109 ns/batch (1048576 calls, 84000000 ns elapsed); 80.681 ns/batch (1048576 calls, 84600064 ns elapsed); 80.299 ns/batch (1048576 calls, 84199936 ns elapsed)

### 1024 values per input

12 KiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:50.988Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 1.602 µs/batch (65536 calls, 104999936 ns elapsed); 1.587 µs/batch (65536 calls, 104000000 ns elapsed); 1.36 µs/batch (65536 calls, 89100032 ns elapsed); 892.641 ns/batch (65536 calls, 58500096 ns elapsed); 1.248 µs/batch (65536 calls, 81799936 ns elapsed)
- SIMD · partial-vector loads/stores: 976.563 ns/batch (65536 calls, 64000000 ns elapsed); 1.039 µs/batch (65536 calls, 68099840 ns elapsed); 955.199 ns/batch (65536 calls, 62599936 ns elapsed); 962.828 ns/batch (65536 calls, 63099904 ns elapsed); 953.676 ns/batch (65536 calls, 62500096 ns elapsed)
- SIMD · full vectors + scalar tail: 953.676 ns/batch (65536 calls, 62500096 ns elapsed); 968.934 ns/batch (65536 calls, 63500032 ns elapsed); 952.148 ns/batch (65536 calls, 62400000 ns elapsed); 953.672 ns/batch (65536 calls, 62499840 ns elapsed); 959.781 ns/batch (65536 calls, 62900224 ns elapsed)

### 16384 values per input

192 KiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:52.341Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 25.732 µs/batch (4096 calls, 105400064 ns elapsed); 25.732 µs/batch (4096 calls, 105400064 ns elapsed); 19.189 µs/batch (4096 calls, 78599936 ns elapsed); 23.193 µs/batch (4096 calls, 95000064 ns elapsed); 17.188 µs/batch (4096 calls, 70400000 ns elapsed)
- SIMD · partial-vector loads/stores: 15.283 µs/batch (4096 calls, 62600192 ns elapsed); 15.088 µs/batch (4096 calls, 61799936 ns elapsed); 15.112 µs/batch (4096 calls, 61900032 ns elapsed); 15.454 µs/batch (4096 calls, 63299840 ns elapsed); 15.503 µs/batch (4096 calls, 63499776 ns elapsed)
- SIMD · full vectors + scalar tail: 14.844 µs/batch (4096 calls, 60800000 ns elapsed); 14.868 µs/batch (4096 calls, 60900096 ns elapsed); 14.893 µs/batch (4096 calls, 60999936 ns elapsed); 15.357 µs/batch (4096 calls, 62900224 ns elapsed); 14.917 µs/batch (4096 calls, 61100032 ns elapsed)

### 262144 values per input

3 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:53.653Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 266.016 µs/batch (256 calls, 68100096 ns elapsed); 296.875 µs/batch (256 calls, 76000000 ns elapsed); 208.203 µs/batch (256 calls, 53299968 ns elapsed); 351.953 µs/batch (256 calls, 90099968 ns elapsed); 405.079 µs/batch (256 calls, 103700224 ns elapsed)
- SIMD · partial-vector loads/stores: 242.969 µs/batch (256 calls, 62200064 ns elapsed); 244.14 µs/batch (256 calls, 62499840 ns elapsed); 244.141 µs/batch (256 calls, 62500096 ns elapsed); 242.187 µs/batch (256 calls, 61999872 ns elapsed); 249.218 µs/batch (256 calls, 63799808 ns elapsed)
- SIMD · full vectors + scalar tail: 245.313 µs/batch (256 calls, 62800128 ns elapsed); 241.016 µs/batch (256 calls, 61700096 ns elapsed); 239.062 µs/batch (256 calls, 61199872 ns elapsed); 247.266 µs/batch (256 calls, 63300096 ns elapsed); 242.187 µs/batch (256 calls, 61999872 ns elapsed)

### 1048576 values per input

12 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:55.120Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 1.628 ms/batch (64 calls, 104199936 ns elapsed); 1.606 ms/batch (64 calls, 102800128 ns elapsed); 1.412 ms/batch (64 calls, 90399744 ns elapsed); 1.563 ms/batch (64 calls, 100000000 ns elapsed); 1.625 ms/batch (64 calls, 104000000 ns elapsed)
- SIMD · partial-vector loads/stores: 1 ms/batch (64 calls, 64000000 ns elapsed); 1.013 ms/batch (64 calls, 64800000 ns elapsed); 993.752 µs/batch (64 calls, 63600128 ns elapsed); 990.624 µs/batch (64 calls, 63399936 ns elapsed); 995.312 µs/batch (64 calls, 63699968 ns elapsed)
- SIMD · full vectors + scalar tail: 964.06 µs/batch (64 calls, 61699840 ns elapsed); 968.752 µs/batch (64 calls, 62000128 ns elapsed); 996.876 µs/batch (64 calls, 63800064 ns elapsed); 965.624 µs/batch (64 calls, 61799936 ns elapsed); 981.252 µs/batch (64 calls, 62800128 ns elapsed)

### 4194304 values per input

48 MiB active arrays; 5 repeats per method; 50 ms target per repeat.
Exact output bits checked for all three methods on this generated fixture before timing.
Recorded: 2026-12-13T19:35:56.557Z. Browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36.

- Ordinary loop: 4.125 ms/batch (16 calls, 66000128 ns elapsed); 4.4 ms/batch (16 calls, 70400000 ns elapsed); 5.406 ms/batch (16 calls, 86500096 ns elapsed); 3.95 ms/batch (16 calls, 63199744 ns elapsed); 5.719 ms/batch (16 calls, 91500032 ns elapsed)
- SIMD · partial-vector loads/stores: 4.644 ms/batch (16 calls, 74299648 ns elapsed); 4.475 ms/batch (16 calls, 71600128 ns elapsed); 4.256 ms/batch (16 calls, 68100096 ns elapsed); 4.075 ms/batch (16 calls, 65200128 ns elapsed); 4.125 ms/batch (16 calls, 65999872 ns elapsed)
- SIMD · full vectors + scalar tail: 4.031 ms/batch (16 calls, 64500224 ns elapsed); 3.994 ms/batch (16 calls, 63899648 ns elapsed); 3.956 ms/batch (16 calls, 63300096 ns elapsed); 3.969 ms/batch (16 calls, 63500032 ns elapsed); 4.062 ms/batch (16 calls, 64999936 ns elapsed)

## Interpretation limits

- This browser-only harness is separate from native lab captures and the earlier fixed-iteration WASM prototype.
- Warmup/calibration are excluded; timed calls include Go dispatch and kernel validation. Repeated arrays may benefit from caches.
- Logical work bytes are two input reads plus an output write, not a measured DRAM-traffic count.
- Browser scheduling, coarse timers, JIT, background work and thermal state can change timings. Five repeats do not establish significance.
- A zero elapsed duration means below timer precision, not free work. A zero median has no speedup or lowest-median ranking.
- SIMD processes multiple values per vector; these methods are serial and do not demonstrate multiple CPU cores.
