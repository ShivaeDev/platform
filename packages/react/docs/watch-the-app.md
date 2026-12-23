# Errors and traces from the browser

What goes wrong in a page is not in the server's log unless the page sends it there. Two lines do that. An app from create-app has both.

## Errors

Call `useBrowserErrors()` from `@shivaedev/react/client/adapters/useBrowserErrors.ts` once, in the component above `SessionApp`. It sends every error that nothing caught to the server. A page, a query and a command that crash are reported without it.

The server removes secrets, limits how many reports it takes, and writes them beside its own errors.

The server also hides every text between quotes. It keeps the other text of your own error messages, so what an error message says about a person outside quotes reaches the log.

## Traces

A trace shows what a click caused: the command, the queries and the SQL behind them. Add the layer once, before the first render:

```ts
import * as Atom from "effect/reactivity/Atom";
import { browserTracing } from "@shivaedev/react/client/adapters/browserTracing.ts";

Atom.runtime.addGlobalLayer(browserTracing({ serviceName: "web" }));
```

Every save of a form, every command of `useAction` and `usePendingCommand`, and every action of a notice starts a trace of its own. The page sends the traces to [your server](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme), which passes them on to your collector. When the page's server does not take traces, because it is not Platform's, the page logs one warning and stops sending.
