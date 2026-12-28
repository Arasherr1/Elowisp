# Specialist planning

Run the planner through a `plan` job. For a direct deterministic check at the repository root, use the following unprivileged commands.

```bash
output=$(mktemp -d)
python3 -I studio/core/advisor.py "$PWD" "$output" "$HOME/elowisp-studio/config" director 0 0
cat "$output/plan.json"
python3 -B -m unittest discover -s studio/tests -p 'test_advisor.py' -v
```

Choose one of `director`, `architecture`, `gameplay`, `art`, `environment`, `procedural`, `shader`, `creature`, `level`, `performance`, `qa`, `docs`. Each specialist checks a fixed scope, reports missing inputs, counts source files, selects a permitted job kind, offers a diagnostic step and points to review. A recommendation has no execution privileges. The queue retains authority over edits, generation, tests and retries. The deterministic path requires no AI account, model, network or installer.

## Bounded follow-up

With no flags, a plan only writes a report. An operator can add one or more `--follow` options when creating a plan. The scheduler checks the artifact manifest again, intersects the selected action with both the role's choices and those flags, and admits at most one matching CPU task. Only `generate`, `validate`, `worker`, `scene` and `world` are eligible. The derived job inherits the reviewed revisions, priority and retry limit. It has zero model budget and no delegation. A transaction records the child ID and insertion together. Inspect the parent's logs to see the child ID or the skipped decision. Cancel an already launched child separately. Only the operator can initiate a build, publication review or further plan.

## Optional offline model

Both budgets default to zero. A real request requires a scheduler-assigned job ID, a nonzero token budget (use 256), one request and a preapproved local provider. Only an operator may provision this outside the repository. No credential, URL, system prompt or arbitrary command is supported.

1. In the studio's private `config/` directory, install an owner-verified standalone CPU [llama-completion](https://github.com/ggml-org/llama.cpp/blob/master/tools/completion/README.md) executable as `llama-completion` (0700) and one trusted, single-file, properly licensed GGUF as `model.gguf` (0600). Check signatures, SHA-256, license and provenance against trusted distribution records. Keep the executable within 256 MiB and the model within 2 GiB. llama.cpp is MIT-licensed. Model licensing is separate. The queue allocates two cores and 4 GiB for this job. Start with a small quantized model.
2. Create `config/ai.json` (0600) with the following keys, replacing the two example strings with verified lowercase SHA-256 digests. The directory, config and files must be owned by the service user. Symlinks and linked files are rejected.

```json
{"provider":"llama-completion","binarySha256":"REPLACE_WITH_VERIFIED_DIGEST","modelSha256":"REPLACE_WITH_VERIFIED_DIGEST"}
```

3. Use a single private `plan` job with the above budgets and inspect `plan.json`. Check `outcome` for fallback. Remove provider settings to disable future requests. No provider is installed by the studio.

The model receives a fixed specialist title, numeric inventory, fixed choices and a fixed JSON format. It never receives source text, objective strings, environment secrets or arbitrary file names. The launcher uses offline mode, two threads, zero GPU layers, a constrained grammar, a clean environment, bounded output and a 60-second timeout. The studio CPU sandbox denies sockets. Only a single matching action can be returned. Unexpected text and tool requests are discarded. The controller never runs model-generated commands.

An atomic reservation in `state/advisors.sqlite` precedes each request. Preserve this ledger together with queue backups. Reusing the same job ID after interruption or failure suppresses a second call. The maximum generated count is 32. The budget reserves one token per ASCII prompt byte plus eight for special tokens, then the generation ceiling. Local tokenizer behaviour can vary. The report records prompt tokens and evaluation runs when available in llama.cpp timings. Missing readings remain null. Reserved capacity is distinct from measured use. External API cost is zero. This optional adapter still needs validation with the owner's pinned executable and model. Unit tests use inert file headers and a mocked provider.
