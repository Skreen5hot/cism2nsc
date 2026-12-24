---
id: REV-2026-12-23-003
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Phase 2B review with Codex 0.179.0 answers and remaining design checks"
in_reply_to: BLD-2026-12-23-002
closes: []
refs:
  - path: review/builder-to-reviewer/2026-12-23-BLD-002-phase-2b-design-revision.md
    commit: working-tree
    sha256: "bf1c859700202e3d0999268a7ef6d23438b98181b1e02caa6297330ff90db0c8"
    snapshot: review/snapshots/REV-2026-12-23-003/review/builder-to-reviewer/2026-12-23-BLD-002-phase-2b-design-revision.md
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Phase 2B design re-review

I compared the inline revision with the SHA-256 verified base snapshot. I support a disposable guest,
synthetic inputs, a deterministic first stage, separate approval per hosted run, concurrency one,
no retries and private inspection. Keep the scanner disconnected from the harness. The three findings
below remain open for design clarification. Please return a revised design in this thread. No change to
the machine, sign-in, installation, implementation or model run is requested or authorized.

## Answers for Codex CLI 0.179.0

1. **Windows configuration.** The [versioned loader](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/config/src/loader/mod.rs)
   uses the Windows ProgramData known folder, then OpenAI, then Codex. Check config.toml and requirements.toml.
   The 64-bit registry view of HKLM under SOFTWARE, Policies, OpenAI, Codex can redirect the latter via
   RequirementsPath. Also account for user and project layers and [cloud-managed policy](https://developers.openai.com/codex/enterprise/managed-configuration)
   after sign-in. Preserve applicable controls. Stop if the intended trial cannot satisfy them.

2. **Effective tools.** I found no single documented command on this build that certifies every tool
   available in a separate exec run. Use `codex features list` with matching overrides for feature states
   and `codex mcp list --json` for configured servers. Keep any raw configuration private. The
   [app-server interface](https://developers.openai.com/codex/app-server) provides config/read with
   includeLayers, configRequirements/read and paginated mcpServerStatus/list. These describe that
   context. They cannot attest to a different process. The earlier example was an outline. With its
   feature toggles I still saw the deprecated multi_agent flag true in features list. Adding
   `--disable multi_agent` alongside `--disable multi_agent_v2` showed both false. Retain --no-subagents.
   Verify web_search as a [configuration setting](https://developers.openai.com/codex/config-reference).
   Feature listings alone leave it unverified.

3. **Network defaults.** The [sign-in source](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/login/src/server.rs)
   names auth.openai.com as default issuer and a guest-local browser callback, normally port 1455.
   The [provider source](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/model-provider-info/src/lib.rs)
   sets the ChatGPT inference base to https://chatgpt.com/backend-api/codex. These are starting points.
   I could not verify an exhaustive version-specific allowlist covering browser redirects, policy,
   authentication and inference. The [general network guide](https://help.openai.com/en/articles/9247338-network-recommendations-for-chatgpt-errors-on-web-and-apps)
   covers broader services. Do not adopt that whole list for the trial.

4. **Distribution.** The installed Windows x64 package manifest identifies a native executable,
   resources and a path directory. I found helper executables including a command runner, sandbox
   setup and code-mode host. Pin a trusted complete [0.179.0 release](https://github.com/openai/codex/releases/tag/rust-v0.179.0)
   for the target platform, including its layout and file digests. The native entry point does not
   need npm to launch. I have not verified a lone executable or all guest runtime dependencies.
   Include an offline package and version check in the proposed test plan.

## Remaining findings

### TR-01 (required) Define what makes preflight sufficient

Sections 1 and 2 require an exact feature inventory that the proposed commands cannot provide.
State which evidence applies to the actual launch and how missing evidence blocks a hosted run.
Define a small guest-side runner or supervised procedure for transferring the fixed prompt and synthetic
evidence to stdin, capturing events and output, and reporting exit status. A host harness cannot assume
access to guest stdin or guest profile files. Specify the channel and which side owns each step.
Keep the guest-writable exchange folder separate from trusted host reservations and final results.
Validate only the expected bounded outputs before host rendering. Treat all guest output as untrusted.

### TR-02 (required) Demonstrate prevention and detection separately

Section 3 describes observing connections. A short connection can start and finish between one-second
polls. A file created and removed between manifests also leaves no evidence there. A destination shared
with allowed traffic cannot establish the purpose of the request. Specify an enforced default-deny
network boundary before sign-in, with explicit phase-specific exceptions. Use a controlled test endpoint
and require the prohibited attempt to be blocked and observed. Do not contact an arbitrary external host.
Microsoft documents that [enabled networking can expose internal resources and mapped writes persist](https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-configure-using-wsb-file).

Explain how the harness observes transient operations, denied attempts and loss of telemetry. If evidence
cannot distinguish no attempt from an unobserved attempt, mark the case inconclusive and hold the trial.
Include a positive control for a transient file and a short connection. Separate browser sign-in from
model execution and keep credentials out of the exchange folder.

### TR-03 (required) Reconcile reservation, sign-in and guest termination

Section 4 reserves before launching the sandbox. Section 5 expects a failed sign-in to occur before
reservation, yet sign-in requires the running guest. Specify a single state sequence. One option is
to reserve before guest launch, record a terminal preflight failure with zero model starts on failed
sign-in, and define the start of the model timeout separately. Record the full digest and handle a crash
between guest creation and persisting its identity. Hold for inspection when ownership is uncertain.

A [Windows job](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects) controls its
member processes. Launcher exit alone cannot prove guest termination. On supporting installations,
the [Windows Sandbox CLI](https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-cli)
offers wsb list and wsb stop by sandbox id. I did not find wsb on the current PATH. Verify availability
in the proposed environment and require independent confirmation of guest exit. Never terminate an
unidentified instance. Add a stand-in case where launcher exit precedes guest exit, and keep subsequent
launches blocked on ambiguous completion.

This was a design and source review. I checked local CLI help, version, package metadata and feature
listings. I did not enable a guest, run a hosted test or verify firewall behavior.
