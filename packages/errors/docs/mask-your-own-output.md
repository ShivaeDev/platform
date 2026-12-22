# Mask your own output

The hosts of `@shivaedev/server` mask what they log, trace and report. Use these functions where no host does, such as in a script, a native RPC server or a tool that prints what another service answered.

| You have                                                            | Use                                | From                          |
| ------------------------------------------------------------------- | ---------------------------------- | ----------------------------- |
| a value for a log                                                   | `redact(value)`                    | `redact.ts`                   |
| a record whose keys must all stay, such as settings                 | `redactRecord(values)`             | `redact.ts`                   |
| failure data for a client, uncut                                    | `redactWire(value)`                | `redact.ts`                   |
| a text                                                              | `redactText(text, isSensitiveKey)` | `sensitive.ts`                |
| a browser's message or stack, which can quote what the person typed | `redactBrowserText(text)`          | `redactBrowserText.ts`        |
| an address path with ids in it                                      | `maskedPath(path)`                 | `maskedPath.ts`               |
| a whole logger                                                      | `redactingLogger(logger)`          | `adapters/redactingLogger.ts` |
| a whole error reporter                                              | `redactingErrorReporter(reporter)` | `redactCause.ts`              |

```ts
import { redact } from "@shivaedev/errors/redact.ts";

redact({ user: "Anna", token: "abc", from: "https://example.com/?q=1" });
// { user: "Anna", token: "<redacted>", from: "https://example.com/?q=<redacted>" }
```

`redact`, `redactRecord` and `redactText` cut a text after 2,048 characters, and the first two keep 50 items of a list. `redactWire` cuts nothing.

## Add names of your own

Each function takes a rule that says which names are secret. Keep the built-in one in yours:

```ts
import { redact } from "@shivaedev/errors/redact.ts";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";

const isPrivate = (key: string) => isSensitiveKey(key) || key === "customerReference";

redact({ customerReference: "A-17" }, isPrivate);
```

For an RPC group, `yield* schemaSensitiveKeys(group, ["customerReference"])` from `schemaSensitiveKeys.ts` makes the rule from the marks in its schemas. A test can ask it whether a field is masked: `policy.forRpc("notes.rename")("weight")`.
