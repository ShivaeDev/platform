# Errors and traces from the browser

What goes wrong in a page is not in the server's log unless the page sends it there. An app that [starts with `startClient` and `SessionApp`](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app) sends it, on the web and on a phone.

## Errors

The page sends every error that nothing caught, and every page, query and command that crashes. The server removes secrets, limits how many reports it takes, and writes them beside its own errors.

The server also hides every text between quotes. It keeps the other text of your own error messages, so what an error message says about a person outside quotes reaches the log.

An app without `SessionApp` calls `useBrowserErrors()` from `@shivaedev/react/client/adapters/useBrowserErrors.ts` once, in its outermost component.

## Traces

A trace shows what a click caused: the command, the queries and the SQL behind them. Every save of a form, every command of `useAction` and `usePendingCommand`, and every action of a notice starts a trace of its own.

The page sends the traces to [your server](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme), which passes them on to your collector. When the page's server does not take traces, because it is not Platform's, the page logs one warning and stops sending.

In the traces the page is called `browser`. Give it a name of your own where several apps share one collector:

```tsx
startClient(<App />, { serviceName: "notes-web" });
```
