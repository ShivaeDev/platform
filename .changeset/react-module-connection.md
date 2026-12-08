---
"@shivaedev/react": minor
---

### Added

- `useConnectionStatus()` reads the session's connection under `SessionApp`, so a client module's route components and the application's `shell` can show Reconnecting.
- `ConnectionProvider` from `@shivaedev/react/client/useConnectionStatus.ts` supplies the connection to an application that does not render `SessionApp`.

### Breaking

- `useConnectionStatus` takes no client. Replace `useConnectionStatus(client)` with `useConnectionStatus()` and render `<ConnectionProvider client={client}>` at the application's root with the client returned by `makeClient`; under `SessionApp` no provider is needed. A call outside both throws while it renders.
