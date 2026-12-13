# Local browser UI

## Run a comparison

From a terminal with `simdlab` available, run:

```text
simdlab ui
```

The command opens **Explore** at a private address on the machine that
launched it. Search or browse the operations available on this machine.
Select an operation and a method, then enter any whole number from 1 to
16,777,216 for the values per input array. The preset sizes are suggestions.
Set **Repeats per method** from 1 to 50. The default is 3, with a 100 ms
measurement target per repeat. For a follow-up comparison of float32 addition,
select **Vectorized addition (partial vectors)** and enter **4,096** values
(type `4096`) and **30** repeats.
Choose **Preview comparison** to bring those settings into **Compare**.
If the values do not fill the last vector, the preview explains how the
selected method handles the remainder. For addition, this can be a partial
vector or a scalar tail, depending on the method.

Each operation card explains what it does and gives an example of where it
is used. **Read the measurement guide** opens its wiki section in a new tab.
The **Wiki** link in the header opens the full bundled wiki. Both work offline.

**Compare** also has a ready-made addition starter. Review the preview and
choose **Run locally**. When the comparison finishes, **Results** shows the
difference in median timing and the individual repeats. **Save report**
downloads Markdown with medians, observed ranges, and a row per repeat.
Current source builds also offer **Copy results** and a selectable report with
manual copy fallback; these controls are available on the public saved sample.
Repeats are collected in one benchmark run. Check numerical correctness and
generated instructions separately from these timings.

In current source builds, Explore starts at 1,048,576 values and the UI addition
starter compares full vectors with a scalar tail at that size. At float32 this
is 4 MiB per input, or 12 MiB for addition's two inputs and output. Released
v0.1.0 and the CLI starter retain 1,024 values. Tiny inputs can favor scalar
because of setup/remainder overhead; larger arrays can amortize it. Very large
arrays may become limited by data movement. These are size examples, not
measured cache boundaries, and a SIMD win is never guaranteed.
The [browser-only addition runner](https://akolybelnikov.github.io/go-simd/browser/)
provides a seven-size sweep and copy/Markdown/JSON exports without installation.
Its measurements use a separate harness from native captures.

The worker keeps the report and the original measurement capture in
`artifacts/experiments/` relative to your working directory. Use
`simdlab ui -artifacts DIR` to choose another folder.

For automation, scripts and SSH, use `simdlab run addition` and the
[CLI reference](cli.md). The browser and terminal use the same addition
validated plan and measuring code; their starter presets differ as described above.

## Open a saved run

- **Open a saved run** in **Results** accepts a `.measurements.json` file from the lab. The
  browser shows the host recorded in the file, material caveats, and a
  batch-size selector for a capture with several measured sizes. The browser
  passes the selected file to the local process only.

## Ask an agent

For interpreting results, the recommended path is **measure first, then copy
the evidence into your existing assistant**. Choose **Interpret results with AI**
in Results. The default copy option and **Copy · GitHub Copilot** prepare a
reviewable prompt; **Save AI context** downloads Markdown for an IDE/chat
attachment. In-app OpenAI/Ollama connections remain optional.
See [the interpretation guide](wiki/35-Interpret-results-with-your-assistant.md).

Both chat buttons explain the current local-model status and link to
[AI setup and model recommendations](wiki/34-AI-setup-and-model-recommendations.md).
No local browser-chat model is currently recommended.

For a step-by-step walkthrough,
see [Chat with an agent](wiki/33-Chat-with-an-agent.md).

Use **Ask an agent about your use case** in **Explore** to describe the type
of data you have, the operation you need, and any precision requirements.
For example, ask which operation fits clipping float32 sensor readings to a
fixed range.

In **Results**, select a batch size if the capture has several, then use
**Interpret results with AI**. Ask what the repeats suggest or what
comparison would help answer a follow-up question. The lab shows recorded
evidence and caveats alongside the model’s explanation. Treat explanations
about cache, bandwidth, and similar bottlenecks as hypotheses to test.

- **Copy to another assistant** is the default. Review the question and
  lab context, then paste it into an assistant you choose.
- **OpenAI** appears when the process starts with `OPENAI_API_KEY` set.
  Launch `simdlab ui` from that environment and choose **Remote · OpenAI · MODEL** in **How to ask**. Use `simdlab ui -openai-model MODEL`
  to select a compatible alternative to the default `gpt-6.1-sol`. This uses the API with your key and is
  billed to your API account. The lab allows up to 24 OpenAI requests per
  session. [GPT-6.1 Sol API documentation](https://developers.openai.com/api/docs/models/gpt-6.1-sol)

For experimental local chat, launch `simdlab ui -ollama`, select **Local · Ollama**,
and choose an installed **Chat model**. Use **Refresh** after installation or a
service restart. Launch with `-ollama -model MODEL` for an explicit initial model.
The selector shows evaluation status and never downloads models. Changing Chat
model cancels the pending reply and starts a new thread; this selection affects
chat only, not the separate launch-time local intent resolver.

Use **Review what will be sent** (or **Review what will be copied** in copy
mode) to inspect the question, recent messages,
catalog, and selected result summary before sending. The lab omits file
paths and raw input arrays from that summary. Keep secrets and sensitive
data out of the question. **Stop** cancels the request from the lab.
The next question includes up to three recent exchanges.
**New chat** clears the thread. Changing provider or reopening the panel
starts a new thread. Chat and benchmark requests take turns.

When an answer includes a suggested experiment, choose **Edit suggested
comparison** to fill in **Explore**. Change the method, batch size, or
repeats, choose **Preview comparison**, and use **Run locally** when you
are ready. The lab uses generated input for that experiment.

`simdlab ui -no-open` prints the private URL for manual use. Keep the
terminal running during the session. Ctrl+C stops the local app. Each launch
opens a separate loopback session. The session expires after 30 minutes and a
plan preview expires after five minutes. Use Explore or the starter button
for a fresh plan.

## Distribution

The [package workflow](../.github/workflows/release.yml) builds Windows amd64
and Linux amd64 archives and checksums. It unpacks each archive and runs the
starter on its platform with a stripped environment. A manual workflow run
produces CI artifacts. A version tag stages the packages in a draft
[GitHub Release](https://github.com/akolybelnikov/go-simd/releases) for review.
Fresh native jobs then download the staged assets, verify SHA-256 and archive
contents, and repeat the standalone CLI/UI smoke test before publication.
Release users extract the archive and run the bundled executable. See the
[release guide](releases.md) for checksums and launch commands and the
[archive quick start](binary-quickstart.txt) bundled with each package.

The [public preview](https://akolybelnikov.github.io/go-simd/) reuses the local
UI to browse the catalog and inspect a saved sum capture, including its repeat
plot, table, and downloadable Markdown report. The site shows the recorded
sample host. Running benchmarks, opening other captures, and agent chat use
the local app. Download the [verified native packages](releases.md) for Windows
amd64 or Linux amd64. See [GitHub Pages deployment](github-pages.md) for the
build, automatic deployment workflow, and local preview commands.
