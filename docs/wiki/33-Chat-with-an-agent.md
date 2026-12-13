# Chat with an agent

For interpreting a measurement, start with the recommended
[copy-to-your-assistant workflow](35-Interpret-results-with-your-assistant).
Measure first, select the result/batch, then copy or save its evidence for
Copilot or another assistant you already use. In-app chat is optional.

Start with [AI setup and model recommendations](34-AI-setup-and-model-recommendations) for local-model testing, installation, and API configuration. No local browser-chat model is currently recommended.

Use chat to learn about SIMD, find an operation for your workload, or discuss
a saved result. Start with one of these questions.

| Where to open chat | A question to try |
| --- | --- |
| **Explore → Ask an agent about your use case** | “I have float32 sensor readings and want to clip them between two bounds. Which operation should I compare?” |
| **Results → Interpret results with AI** | “Were these repeats consistent? What comparison would help me understand the difference?” |

In Results, choose the batch size first if the capture contains several.
The answer uses the context for that selected batch.

## Choose how to ask

The panel opens on **Copy · your assistant (recommended)**. Review or edit your question,
review what will be copied, and paste it into the assistant you already
use. Preparing the context works offline. **Remote · OpenAI** is an
optional connection.

### OpenAI

Set `OPENAI_API_KEY` in the terminal that launches `simdlab`. Replace the
example text with your own API key.

**Windows PowerShell**

```powershell
$env:OPENAI_API_KEY = 'your-api-key'
simdlab ui
```

**macOS or Linux terminal**

```sh
export OPENAI_API_KEY='your-api-key'
simdlab ui
```

Select **Remote · OpenAI · MODEL** in **How to ask**. The default model is
`gpt-6.1-sol`; configure a compatible alternative with `simdlab ui -openai-model MODEL`. Requests use your API account, and this lab
session allows up to 24 OpenAI requests. [OpenAI API setup](https://developers.openai.com/api/docs/quickstart)

## Send a question and follow up

Write your question, expand **Review what will be sent** to inspect the
context, then choose **Send**. Continue with a follow-up in the same panel.
The lab includes up to three recent exchanges with the next question.
In copy mode, the preview is labeled **Review what will be copied**.

The shared context includes catalog information and, in Results, the
selected batch’s measured timings, host details, and caveats. File paths
and raw arrays are omitted. Your typed question is also sent to the chosen
provider. Review it before sharing private data.

**Stop** cancels the pending request. **New chat** clears the conversation.
Changing provider or Chat model, or closing and reopening the panel, starts a new thread.
If a reply fails or takes too long, you can copy the question and context.

## Try a suggested comparison

If the answer offers **Edit suggested comparison**, choose it to fill in
Explore. Review or change the method, batch size, and repeat count. Choose
**Preview comparison**, then **Run locally** to approve the measurement.
The experiment uses generated inputs.

Keep the measured evidence and caveats alongside the explanation. A proposed
cache or bandwidth explanation is a hypothesis you can test with another
comparison. [Understanding results](06-Understanding-results)
