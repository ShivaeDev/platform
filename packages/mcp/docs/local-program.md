# Serve tools from a local program

A client on a person's computer can also start your tools as a program. There is no sign-in, and everybody who can start the program can use all of its tools.

```ts
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { mcpStdio } from "@shivaedev/mcp/stdio.ts";

mcpStdio({ name: "Weather", version: "1", tools: weatherTools }).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain);
```

`weatherTools` is made like `noteTools` in the [guide](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#readme), and `Layer.mergeAll` joins several. **Write nothing to stdout yourself, because the client reads its messages there.** Log with `Effect.log`, which goes to stderr. Because nobody signs in, the tools cannot ask for `SessionUser`.

In a story, `localAiClient(weatherTools)` from `@shivaedev/test-kits/mcp/aiClient.ts` calls them as in [the guide](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#test-it), without a person.
