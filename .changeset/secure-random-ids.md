---
"@shivaedev/agent-claude-code": minor
"@shivaedev/agent-codex": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/agent-claude-code`: `claudeCodeLayer` and `makeClaudeBackend` read `SecureRandom` from Effect's environment for the UUID of each input they send. The server's app host provides it; elsewhere add `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`.
- `@shivaedev/agent-codex`: `codexLayer` reads `SecureRandom` from Effect's environment for the client message id of queued or steering input without its own id. The server's app host provides it; elsewhere add `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`.
- `@shivaedev/server`: `localTracing` reads `SecureRandom` from Effect's environment for the id of each recorded run. Compose it with `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`. The development configuration of `otlpTracing` still needs nothing extra.
