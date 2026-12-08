---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: a `NoticeHost` rendered inside another `NoticeHost` throws while it renders, so an app has one host and every notice shows in one place; a page the build prerendered still hydrates under the app's one host. An app that still mounts a host in its `shell` beside the one it passes `SessionApp` as `notices` removes the one in the `shell`.

### Fixed

- `@shivaedev/react`: a `NoticeHost` whose app disposes its atom registry in the same task that unmounts the host closes without throwing "registry is disposed".
