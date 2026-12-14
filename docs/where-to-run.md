# Choose where to run SIMD Lab

**Try the demo immediately in your browser, without installation. For native Go
measurements, install SIMD Lab on the machine you want to measure—your computer
or a cloud VM—and run it there.**

| Goal | What runs, and where | Installation |
| --- | --- | --- |
| Try the [WebAssembly demo](https://akolybelnikov.github.io/go-simd/browser/) | All 23 operations in a Web Worker on your browsing device; configurable methods, sizes and 1–50 repeats | None; open the page and choose Run |
| Measure native Go on your computer | Native SIMD Lab executable on that computer; full operation catalog | [Windows/Linux amd64 binary](releases.md), or [build from source](cli.md#install-the-cli-from-source) |
| Measure native Go on a cloud VM | Native executable inside the target VM, controlled through SSH or a tunneled UI | Install the matching native app on the VM |

The demo produces real timings using your device's CPU through the browser's
WebAssembly runtime. They describe that runtime and its vector support; they
do not establish native Go performance. Native results describe the OS, CPU
features and runtime visible to the native process. A cloud VM's result
describes that VM environment, including shared-host or virtualization effects.

GitHub Pages hosts the demo files. Opening that page on your laptop runs the
demo on your laptop. It does not execute a benchmark on GitHub's servers or
on a cloud VM you own. Browser and native measurements have separate harness
identities and should be interpreted separately.

## Try the browser demo

1. Open the [WebAssembly lab](https://akolybelnikov.github.io/go-simd/browser/).
2. Wait for **Ready**, select an operation and its methods, then choose 1–50
   repeats (default 5). Choose **Run small → large sweep**, or enter a size
   and choose **Run this size**. The sweep covers 16 through 4,194,304 values.
3. Use **Copy results**, **Copy for AI interpretation**, **Download Markdown** or
   **Download JSON** to keep and interpret the observations.

No Go toolchain, native application or AI account is needed. The page downloads
the compiled Go module and runs it in a worker on your current device. Keep
the tab visible while measuring. Results stay in the browser until you copy
or download them. See [browser execution and size limits](../examples/browserwasm/README.md).
Serial methods are selected by default. Parallel addition is an explicit opt-in
and measures browser goroutine scheduling, not native multicore scaling.

## Measure your own computer

Download the package matching the target computer from [release v0.1.0](https://github.com/akolybelnikov/go-simd/releases/tag/v0.1.0).
Follow the [checksum and extraction instructions](releases.md#verify-and-launch).
The Windows amd64 and Linux amd64 packages run without Go or Ollama.

From the extracted Windows package, in PowerShell:

```powershell
cd simdlab-windows-amd64
.\simdlab.exe ui
```

From the extracted Linux package:

```sh
cd simdlab-linux-amd64
./simdlab ui
```

The app opens its private browser panel. In **Explore**, choose the operation,
method, values per input and repeats; preview the settings and choose **Run
locally**. For a larger example, choose Addition, the full-vector method
`SIMDTail`, and 1,048,576 values per input (4 MiB per float32 input).
The executable measures the computer where you launched it; the browser is
its control panel. See the [local UI guide](local-ui.md).

For a terminal-only starter, use `./simdlab run addition` on Linux or
`.\simdlab.exe run addition` on Windows. The starter uses 1,024 values; it is a
quick smoke comparison. Results and reports are saved under
`artifacts/experiments/` relative to the directory where you run the app.
See [custom sizes and strategies](cli.md#review-a-custom-benchmark-without-ollama)
for CLI comparisons with larger inputs. Current source UI builds have newer
controls and larger defaults than the v0.1.0 packages.

## Measure a cloud VM over SSH

Use an existing **Linux amd64 (x86_64) VM** with SSH access for this example.
The published Linux package targets that OS/architecture. Other targets need
a compatible source build and their own native validation.

1. From your computer, connect to the VM. Replace `USER` and `HOST` with your
   SSH username and VM address:

   ```sh
   ssh USER@HOST
   ```

2. In that SSH session, download, verify and extract the package in your VM's
   home directory, then run the native starter:

   ```sh
   cd ~
   curl -fLO https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-linux-amd64.tar.gz &&
   curl -fLO https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-linux-amd64.tar.gz.sha256 &&
   sha256sum -c simdlab-linux-amd64.tar.gz.sha256 &&
   tar -xzf simdlab-linux-amd64.tar.gz &&
   cd simdlab-linux-amd64 &&
   ./simdlab run addition
   ```

   Continue to extraction/execution only if checksum verification succeeds.
   This runs **on the VM**, and the printed report/evidence paths are VM paths.
   No Go or model installation is needed for the downloaded native package.

3. For a larger native sweep, run the exact-plan CLI on the VM:

   ```sh
   ./simdlab experiment -preview -group addition -variants scalar,simd-scalar-tail -sizes 1024,262144,1048576,4194304 -count 5 -benchtime 100ms
   ```

   Review its displayed sizes, methods and host, then paste the exact
   `run sha256:…` line it prints to start the approved plan. The preview itself
   does not run the benchmark. See the [CLI walkthrough](cli.md#review-a-custom-benchmark-without-ollama).

4. From a terminal on **your own computer**, copy the VM's saved reports back:

   ```sh
   scp -r USER@HOST:simdlab-linux-amd64/artifacts/experiments ./cloud-results
   ```

   Open the downloaded Markdown report, or open a downloaded
   `.measurements.json` capture through your locally installed SIMD Lab's
   **Results → Open a saved run**. Native captures retain the VM's recorded host.
   Copy the report or selected evidence into your assistant for interpretation.

### Optional: control the VM's native app from your browser

In your SSH session on the VM, start:

```sh
./simdlab ui -no-open
```

It prints a private URL such as `http://127.0.0.1:49152/#SESSION_TOKEN`.
In a second terminal on your own computer, forward that same port over SSH:

```sh
ssh -N -L 127.0.0.1:49152:127.0.0.1:49152 USER@HOST
```

Replace **both** occurrences of `49152` with the port actually printed by the
VM. Then open the exact printed URL, including its session token, in your own
browser. Keep both terminals running. The app expects the same loopback host
and port, so use `127.0.0.1` and the same port at both ends of the tunnel.
The SSH tunnel carries the control panel; the native benchmark and saved
artifacts remain on the VM. This is separate from the public WebAssembly demo.
