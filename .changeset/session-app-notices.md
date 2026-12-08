---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `SessionApp` and `sessionRouter` take `notices`, a component that wraps every route around the `shell`, marketing pages included. Mount the application's `NoticeHost` there instead of in the `shell`, so the notice `leaving(effect, { notice })` publishes, such as an account deletion's, shows on a marketing home at `/`. An application that wrapped its marketing layout in a `NoticeHost` of its own only for that notice, as Marginalia's `MarketingLayout` does with `AppNotices`, can drop that wrapper and move its host from the `shell` to `notices`.
