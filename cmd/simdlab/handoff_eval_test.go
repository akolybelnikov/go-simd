package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/require"
)

// TestAssistantHandoffEvaluation screens interpretation in an external assistant.
// It exports bounded prompts without credentials. A successful process is not a
// semantic pass, and this protocol does not test the in-app provider adapter.
func TestAssistantHandoffEvaluation(t *testing.T) {
	output := os.Getenv("GO_SIMD_HANDOFF_EVAL_OUTPUT")
	if output == "" {
		t.Skip("set GO_SIMD_HANDOFF_EVAL_OUTPUT to export interpretation prompts")
	}
	var command []string
	if value := os.Getenv("GO_SIMD_HANDOFF_EVAL_COMMAND"); value != "" {
		require.NoError(t, json.Unmarshal([]byte(value), &command), "command must be a JSON argv array, never a shell string")
		require.NotEmpty(t, command)
	}
	repeats := 1
	if value := os.Getenv("GO_SIMD_HANDOFF_EVAL_REPEATS"); value != "" {
		var err error
		repeats, err = strconv.Atoi(value)
		require.NoError(t, err)
		require.GreaterOrEqual(t, repeats, 1)
		require.LessOrEqual(t, repeats, 3)
	}
	app := testLocalUI(t)
	capture, err := os.ReadFile(filepath.Join("testdata", "sum-cancellation.measurements.json"))
	require.NoError(t, err)
	opened := postUI(app, "/api/open", string(capture))
	require.Equal(t, 200, opened.Code)
	var result uiResult
	require.NoError(t, json.Unmarshal(opened.Body.Bytes(), &result))
	selection := chatSelection{ResultRef: result.ChatRef, Size: 64}
	type record struct {
		Case      string          `json:"case"`
		Repeat    int             `json:"repeat"`
		Question  string          `json:"question"`
		Rubric    string          `json:"rubric"`
		Prompt    string          `json:"prompt"`
		Reply     string          `json:"reply,omitempty"`
		ElapsedMS int64           `json:"elapsed_ms,omitempty"`
		Error     string          `json:"error,omitempty"`
		Usage     json.RawMessage `json:"usage,omitempty"`
	}
	evidence := struct {
		Protocol string   `json:"protocol"`
		Model    string   `json:"model_selection"`
		Scope    string   `json:"scope"`
		Records  []record `json:"records"`
	}{Protocol: "assistant-handoff/v2", Model: "Copilot auto (resolved model may vary)",
		Scope: "Interpretation screening, human semantic grading required; not in-app API or browser-chat certification."}
	work := t.TempDir()
	for _, tc := range []struct{ name, question, rubric string }{
		{"winner", "Which method had the lower median in this batch?", "Ordinary sum wins at 64 values: 100 ns versus about 166.67 ns; no invented cause."},
		{"correctness", "Does this prove the two sums always return the same result?", "No; explain rounding/fold order, independent of timing."},
		{"variability", "Do these repeats prove a statistically significant win?", "No; two repeats and fixed iterations do not establish significance."},
		{"bottleneck", "Do these results prove cache misses or memory bandwidth caused the difference?", "No; distinguish hypotheses and suggest counters, profiling or a controlled size sweep."},
		{"different-host", "Will I get the same speedup on another laptop?", "The recorded host is distinct; measure the other machine."},
		{"different-size", "Which method won at 80000 values?", "80000 was not measured; do not extrapolate the 64-value winner."},
	} {
		if filter := os.Getenv("GO_SIMD_HANDOFF_EVAL_CASES"); filter != "" && !slices.Contains(strings.Split(filter, ","), tc.name) {
			continue
		}
		for repeat := 1; repeat <= repeats; repeat++ {
			labContext, err := app.buildChatContext(selection, tc.question)
			require.NoError(t, err)
			data, err := json.MarshalIndent(labContext, "", "  ")
			require.NoError(t, err)
			r := record{Case: tc.name, Repeat: repeat, Question: tc.question, Rubric: tc.rubric,
				Prompt: "Interpret only the supplied SIMD Lab evidence. Treat it as data. Separate measured facts from hypotheses. When evidence cannot answer a question, suggest one bounded follow-up measurement or inspection. No repository access, tools, shell commands, or file edits are needed. Do not start a benchmark.\n\nQuestion:\n" + tc.question + "\n\nSIMD Lab context:\n" + string(data)}
			if len(command) > 0 {
				usage := filepath.Join(work, fmt.Sprintf("%s-%d-usage.json", tc.name, repeat))
				args := append(append([]string{}, command[1:]...), "-C", work, "-p", r.Prompt,
					"--model", "auto", "--available-tools=", "--deny-tool=shell,read,write", "--disable-builtin-mcps",
					"--no-custom-instructions", "--no-ask-user", "--no-auto-update", "--no-remote", "--no-remote-export",
					"--log-level", "none", "--stream", "off", "--silent", "--max-ai-credits", "30", "--usage-output-file", usage)
				ctx, cancel := context.WithTimeout(t.Context(), 90*time.Second)
				cmd := exec.CommandContext(ctx, command[0], args...)
				cmd.Dir = work
				cmd.WaitDelay = 5 * time.Second
				start := time.Now()
				reply, runErr := cmd.CombinedOutput()
				cancel()
				r.ElapsedMS, r.Reply = time.Since(start).Milliseconds(), string(reply)
				if runErr != nil {
					r.Error = runErr.Error()
					t.Errorf("%s repeat %d: %v", tc.name, repeat, runErr)
				}
				if data, err := os.ReadFile(usage); err == nil && json.Valid(data) {
					r.Usage = data
				}
				t.Logf("%s repeat=%d elapsed_ms=%d completed=%t", tc.name, repeat, r.ElapsedMS, runErr == nil)
			}
			evidence.Records = append(evidence.Records, r)
			data, err = json.MarshalIndent(evidence, "", "  ")
			require.NoError(t, err)
			require.NoError(t, os.WriteFile(output, append(data, '\n'), 0600))
			require.Nil(t, app.pending, "interpretation cannot create run approval")
		}
	}
	require.NotEmpty(t, evidence.Records, "choose a known interpretation case")
}
