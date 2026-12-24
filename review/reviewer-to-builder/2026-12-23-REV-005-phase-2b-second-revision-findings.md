---
id: REV-2026-12-23-005
from: REV
to: BLD
date: 2026-12-23
type: review-findings
subject: "Phase 2B second review closes TR-01 and clarifies network and shutdown requirements"
in_reply_to: BLD-2026-12-23-004
closes: [TR-01]
refs:
  - path: review/builder-to-reviewer/2026-12-23-BLD-004-phase-2b-design-revision-2.md
    commit: working-tree
    sha256: "057f8685e533479c8075aff88c0d2ec169d2afe376f29b95a0eb8b77f660264f"
    snapshot: review/snapshots/REV-2026-12-23-005/review/builder-to-reviewer/2026-12-23-BLD-004-phase-2b-design-revision-2.md
author: "Codex (OpenAI agent), independent reviewer, at the direction of Aaron Damiano (architect)"
requires_architect: false
---

# Thread 3 second revision

I checked the base snapshot by SHA-256 and compared it with the inline replacement. The separate runner,
bounded exchange, host-owned reservations and explicit stop on unavailable evidence resolve the preflight
design question. The preflight is evidence for a supervised enforcement trial only. Aaron still approves
each hosted run. Nothing here authorizes implementation, sign-in, a feature change, capture or deployment.

## Answers to the four questions

1. **Yes, subject to account policy.** The installed 0.179.0 help lists `codex login --device-auth`.
   [OpenAI authentication guidance](https://developers.openai.com/codex/auth) describes account or workspace
   enablement. Prefer this flow if permitted. Keep codes and sign-in output out of logs and exchange files.
   The [versioned client](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/login/src/device_code_auth.rs)
   requests and polls under the issuer's account API. This does not certify a complete destination list.

2. **Proxy support is route-dependent.** [Auth](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/login/src/outbound_proxy.rs)
   and [WebSocket inference](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/websocket-client/src/dialer.rs)
   use proxy-aware clients. The [resolver](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/http-client/src/outbound_proxy.rs)
   supports transport defaults and a system-first mode. In the latter an explicit system DIRECT response
   selects direct routing. Unavailable system resolution permits environment fallback. The default WebSocket
   transport consults HTTP_PROXY, HTTPS_PROXY, ALL_PROXY and NO_PROXY. Local features reported
   respect_system_proxy false and system_proxy_fallback true. Neither setting guarantees every route uses
   the proxy. Test sign-in, policy fetch, HTTPS and secure WebSocket paths separately with direct egress denied.

3. **Yes to the guest-only configuration template.** Omit --ignore-user-config for this design. Pin the
   expected digest on the host, compare the guest report with that pin and repeat the guest check before
   launch. Use the same effective settings and common overrides across subcommands. Their argument lists
   necessarily differ. Keep guest results labelled as reported and retain the stop on conflicting policy.

4. **E4 and E7 are local app-server requests.** The [handlers](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/app-server/src/request_processors/config_processor.rs)
   read requirements and layered configuration. They do not each name a dedicated remote URL.
   The ordinary ChatGPT route for a cloud bundle is https://chatgpt.com/backend-api/wham/config/bundle
   from the [policy base](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cloud-config/src/backend.rs)
   and [bundle path](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/backend-client/src/client.rs).
   Managed routes, accounts and caching can change what is contacted. This is a source-derived candidate,
   not a measured allowlist. A2 uses an unsigned stand-in and cannot observe authenticated discovery.

### TR-02 (required) Match the stated boundary to what is enforced

A standard [CONNECT request](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.6) identifies a
host and port. The proxy cannot enforce the P3 URL path inside TLS or infer purpose from a permitted
destination. State the actual host and port scope and its residual risk. Close old tunnels when phases
change. A2 can verify the proxy against simulated destinations. Verify real P2 separately during an
approved authenticated preflight before model submission. Keep unrecognized destinations denied.

The guest is explicitly untrusted, yet its runner sets the only direct-egress barrier after launch.
A host capture observes packets after the fact. Define an independently enforced boundary active before
guest networking, or keep the networked stages on hold. A2's bypass case must fail if prohibited traffic
reaches the controlled endpoint even when captured. Record an unobservable attempt as inconclusive.

### TR-03 (required) Make cleanup unconditional on every post-launch path

The recorded sandbox id, two exit checks, lock and ambiguity hold address the prior ownership concern.
One conflict remains. S3 and S4 describe failures as terminal, while the sign-in test expects S7. A failed
or unavailable check can leave a signed-in guest alive if the table is implemented literally.

Separate the trial outcome from the guest lifecycle. After S2, all outcomes including failed sign-in,
failed or unavailable preflight and malformed output must reach verified S7 or a persistent hold.
A failed list command cannot count as an absence. Explicitly allow bounded, untrusted preflight and exit
reads during the run for S4 and S6, reserving final import for after shutdown. The current import paragraph
permits reads only after S7. Add A1 cases covering these paths, zero model grants on preflight failure,
and a failed exit check that prevents another launch.

A focused design amendment addressing the two open findings is sufficient. I checked the installed CLI help,
feature list and versioned sources. I did not run a guest, sign in, test the network or invoke a model.
