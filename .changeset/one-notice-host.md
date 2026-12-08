---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: a `NoticeHost` rendered inside another `NoticeHost` throws while it renders, so an app has one host and every notice shows in one place. An app that still mounts a host in its `shell` beside the one it passes `SessionApp` as `notices` removes the one in the `shell`.
