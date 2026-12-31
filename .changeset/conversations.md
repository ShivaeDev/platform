---
"@shivaedev/chat": minor
"@shivaedev/client": minor
"@shivaedev/http": minor
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/chat`: Conversations for apps on Effect UI. `agent(name, path)` and `AgentChat(h, agent)` are a whole chat with an agent that speaks AG-UI: its answer streams in, somebody can stop it and try again, and it goes on while they are on another page. `inBrowser` holds tools that run on the page, and each tool's answer is drawn like a column of a table. `Chat` shows messages that your server keeps, and `Composer` is the field alone. What somebody has written stays until it has arrived, also after a reload.
- `@shivaedev/http`: `agentRoute(agent)` makes a handler of an agent of `effect/ai`: `httpRoute("POST", "/api/help", "signedIn", agentRoute(agent))`. A tool finds who asks in `SessionUser`.
- `@shivaedev/client`: Parts of a page can keep words for the person who is signed in with Effect's `KeyValueStore`. They go when the person signs out and after seven days, like the drafts of a form.

### Quality rules

- `@shivaedev/quality`: `boundaries/open-routes` also reports `AgUiServer.layerHttp`, which serves an agent to everybody. Write `httpRoute` with `agentRoute(agent)`.
