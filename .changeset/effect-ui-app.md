---
"@shivaedev/client": minor
"@shivaedev/contract": minor
"@shivaedev/react": patch
"@shivaedev/quality": patch
---

### Added

- `@shivaedev/client`: Open an app on Effect UI. `sessionApp` takes one page for each route and who may see it, sends a visitor to sign in and back, and gives each person a registry of their own. `connect` makes the app's client, `live` lets a component read a contract's query, `sends` sends a command, `Session` and `SignOut` belong to whoever is signed in, and `openApp` shows it all in the page.
- `@shivaedev/contract`: `CommandRefused` hears why a command failed before the screen that sent it does, and a bound query has a `name`.

### Changed

- `@shivaedev/react`: Error reports from the browser are sent by `@shivaedev/client`.

### Fixed

- `@shivaedev/quality`: `Command.Service.toLayer` of Effect UI is not taken for the handlers of a contract.
