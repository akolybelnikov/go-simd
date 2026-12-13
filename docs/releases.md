# Binary releases

Current release: **[v0.1.0](https://github.com/akolybelnikov/go-simd/releases/tag/v0.1.0)**.

No installation is needed for the [browser WebAssembly demo](https://akolybelnikov.github.io/go-simd/browser/).
Install the native app below on the machine whose native Go performance you
want to measure: your computer or a cloud VM. [Local and cloud/SSH examples](where-to-run.md)

| Platform | Download | Checksum |
| --- | --- | --- |
| Windows amd64 | [ZIP](https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-windows-amd64.zip) | [SHA-256](https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-windows-amd64.zip.sha256) |
| Linux amd64 | [tar.gz](https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-linux-amd64.tar.gz) | [SHA-256](https://github.com/akolybelnikov/go-simd/releases/download/v0.1.0/simdlab-linux-amd64.tar.gz.sha256) |

SIMD Lab packages target **Windows amd64** and **Linux amd64**, with native
execution checked on GitHub's Windows and Ubuntu runners. Each archive contains
`simdlab`, a quick start, and third-party notices. Go and Ollama are unnecessary
for comparisons. Optional agent chat has separate setup and remains experimental.

The archives package `simdlab` and its embedded UI/wiki. The other developer
commands, `simdbench` and `simdreport`, remain available through
[source installation](cli.md#install-the-cli-from-source). Other OS/architecture
packages require native validation before being added.

## Verify and launch

Download the archive for your platform and its matching `.sha256` file from
[GitHub Releases](https://github.com/akolybelnikov/go-simd/releases). The checksum
line names the exact archive it covers.

Windows PowerShell, from the download directory:

```powershell
$expected = ((Get-Content .\simdlab-windows-amd64.zip.sha256).Trim() -split '\s+')[0]
$actual = (Get-FileHash .\simdlab-windows-amd64.zip -Algorithm SHA256).Hash
if ($actual -ne $expected) { throw 'Checksum mismatch' }
Expand-Archive .\simdlab-windows-amd64.zip -DestinationPath .
cd simdlab-windows-amd64
.\simdlab.exe ui
```

Linux, from the download directory:

```sh
sha256sum -c simdlab-linux-amd64.tar.gz.sha256
tar -xzf simdlab-linux-amd64.tar.gz
cd simdlab-linux-amd64
./simdlab ui
```

Use Explore or the addition starter, preview the settings, then choose
**Run locally**. Results includes repeat timings and a downloadable report.
Keep the terminal running until finished; Ctrl+C stops the app. For SSH or
scripts, use `./simdlab run addition` (`.\simdlab.exe run addition` on Windows).
Measurements and reports are saved under `artifacts/experiments/` relative to
the directory where the binary runs. See the [local UI guide](local-ui.md).

## Maintainer release procedure

1. Start from a clean, synchronized `main` and verify its checks workflow.
   Choose an unused version tag; never move a published release tag.
2. Push a signed version tag. The [package workflow](../.github/workflows/release.yml)
   runs local-UI tests and release-tool tests, builds native Windows/Linux
   binaries, includes runtime/dependency notices, and creates archives/checksums.
3. Each runner extracts and executes its archive outside the checkout with Go
   environment variables, Go on PATH, and the OpenAI API key removed. The smoke
   test exercises CLI help, the CLI addition starter, the embedded UI, a measured
   comparison, saved Markdown/evidence, and reopening that evidence.
4. The workflow uploads the packages into a **draft** GitHub Release, downloads
   those actual release assets on fresh native runners, checks SHA-256 and exact
   archive contents, and repeats the standalone smoke test. Draft verification
   does not need `setup-go`. Both native verification jobs must pass.
5. Review the release notes and target/tag identity, then publish the verified
   draft. Download the public assets once more and verify checksums. Update the
   site/download documentation, project status, and local implementation records.

For a manual packaging check without a tag, run the workflow on `main`; it
produces checked CI artifacts without creating a release. Local packaging uses:

```text
python scripts/package-simdlab.py package bin/simdlab.exe windows-amd64 dist
python scripts/package-simdlab.py verify dist windows-amd64
```

Use a Linux-native binary and `linux-amd64` on Linux. Package creation needs the
repository's Go toolchain; verifying a downloaded archive only needs Python 3.12
and a compatible native OS. The binaries themselves do not need Python.
