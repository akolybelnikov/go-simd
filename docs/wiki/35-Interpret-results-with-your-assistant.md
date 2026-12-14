# Interpret results with your assistant

This guide covers current source builds and the public sample. Released
`v0.1.0` uses the earlier **Ask an agent** / **Copy to another assistant** labels;
the dedicated Copilot choice and Markdown context download require a newer build.

The recommended workflow is **measure locally → review the evidence → ask an
assistant to interpret it → choose the next comparison yourself**. Start with
an assistant you already use; no model installation or API key is needed in
SIMD Lab to prepare the context.

## Copy or save the selected results

1. Run a comparison or open a saved capture. In Results, select the batch size.
2. Choose **Interpret results with AI**. The panel opens on the recommended
   copy option, with a suggested interpretation question.
3. Review the copied context. It includes the selected operation, input recipe,
   recorded host, repeat timings, medians, observed ranges and caveats. Local
   paths and raw input arrays are omitted.
4. Choose **Copy question and context**, then paste it into your assistant.
   Alternatively, **Save AI context** downloads `simdlab-ai-context.md`.
5. Check the explanation against the report. Treat cache/bandwidth explanations
   as hypotheses. Return to Explore to configure and approve the next run.

The public sample also offers this handoff. Its context describes the saved
sample's recorded host, not a new measurement of your browser.

## GitHub Copilot

Choose **Copy · GitHub Copilot**, then paste into Copilot Chat in your IDE or
GitHub. This is a clipboard handoff: the lab does not sign in to GitHub or make
Copilot inference requests. In an IDE, you can instead open the saved Markdown
file and add it as chat context using the IDE's supported file-context controls.

Repository ownership is not required to ask questions about a repository you
can read. Copilot must be available to your own account and enabled for the
repository; visiting this public repository does not guarantee a chat button or
give you the owner's subscription. Availability and interface depend on your
plan and account/organization policies.
[GitHub's repository-question prerequisites](https://docs.github.com/en/copilot/get-started/quickstart-for-using-github-copilot-on-github-com)

If available, open [Copilot on GitHub](https://github.com/copilot), select
`akolybelnikov/go-simd` as repository context and paste the copied question and
results. Selecting the repository supplies code context; it does not send your
browser or local benchmark results automatically. Ask for interpretation and a
next experiment, then review the answer against the recorded evidence.

This repository includes `.github/prompts/interpret-results.prompt.md` as a
reusable interpretation prompt for IDEs supporting Copilot prompt files.
Invoke it with the copied/attached evidence; opening the file does not run it.
[GitHub prompt-file documentation](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-files)

As checked on 13 December 2026, GitHub documents a Free plan with a limited
allowance and Auto model selection. Availability depends on your account and
policies; the lab does not promise a particular free model or unlimited use.
[GitHub Copilot plans](https://docs.github.com/en/copilot/get-started/plans)

## Optional in-app chat

OpenAI and Ollama remain optional connections in the local app. Selecting a
local startup model makes it available when you choose Ollama; opening the
panel still defaults to copying. The existing local model results do not support
a browser-chat recommendation. See [AI setup and model testing](34-AI-setup-and-model-recommendations).

Copilot SDK/CLI authentication is a possible future in-app adapter. It requires
its own account/plan check, tool restrictions, cancellation, sharing controls
and evaluation. A GitHub repository connection alone is not that adapter.
[Copilot SDK authentication](https://docs.github.com/en/copilot/how-tos/copilot-sdk/auth/authenticate)
