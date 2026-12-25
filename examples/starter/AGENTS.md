# Starter application

`@shivaedev/create-app` copies this app for everybody who starts on Platform, so every line here is read, owned and paid for by all of them. Keep it small enough to understand in one sitting: one domain table, a notes page and signing in. What a new app's own agents read is [`app-agents.md`](app-agents.md), and it holds here too.

- **A generated app has no repository around it.** Nothing here may need a file outside this folder, so the pnpm catalog and the TypeScript settings are its own. `pnpm-workspace.copy.yaml` is the new app's workspace file.
- **A story here is about the app:** about one for each thing a person does, because each owner pays for it on every run. What Platform promises is proven in its packages. What only a whole app can show, such as a deploy or the development server, goes to `src/platform-stories`, which new apps do not get.
- **Errors and traces leave a production app only through the server's OTLP pipeline,** because it hides secrets. `SessionApp` sends the browser's errors there too, so add no error service beside it.

The [README](README.md) says how to run it here and how to check a generated app.
