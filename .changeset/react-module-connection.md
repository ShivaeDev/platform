---
"@shivaedev/react": minor
---

### Added

- `ConnectionProvider` from `@shivaedev/react/client/useConnectionStatus.ts` supplies the connection to an application that does not render `SessionApp`.

### Breaking

- `useConnectionStatus` takes no client and reads the connection of the screen it renders in: under `SessionApp`, the session's connection, so a client module's route components and the application's `shell` can show Reconnecting; elsewhere, the client of the nearest `ConnectionProvider`. A call outside both throws while it renders. To migrate, render `<ConnectionProvider client={client}>` with the client returned by `makeClient` where the application provided its own client context, and call `useConnectionStatus()` instead of passing a client. A surface that renders with no connection, such as a preview or a test, also renders inside a `ConnectionProvider`, for example with a fake idle `ActiveClient`.
