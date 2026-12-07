---
"@shivaedev/mcp": minor
---

### Breaking

- `mcpStdio` returns the server as an Effect instead of a Layer and writes its logs to stderr for the whole run, including toolkit Layer construction. A Layer that fails at startup logs its failure on stderr and fails with `StdioServerFailed`, so `NodeRuntime.runMain` exits with code 1 and no longer prints the failure on stdout, the JSON-RPC stream. Drop `Layer.launch` and `Effect.provideService(Logger.LogToStderr, true)` from the entry point: `mcpStdio(options).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain)`.
