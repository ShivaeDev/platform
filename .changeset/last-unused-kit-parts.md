---
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-kits`: `fakeGitHubApp` no longer takes `installations`, and no token request has the outcome `"not found"`. Leave the option out: every installation exists. For a story in which one is missing, script the 404 on `github.server` for the route `token`.
- `@shivaedev/test-story`: `otlpReceiver` no longer has `tracerLayer` and `flush`, and `server/otlpTracing.ts` with the type `OtlpTracerOptions` is gone. Build Effect's `OtlpTracer.layer` with `` url: `${receiver.url}/v1/traces` ``, and send its spans with `receiver.flushHost`, provided with the context that the layer was built into.
