---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `FailureLayout` carries the failure as `error`, so an application's `loadFailure` screen or `QueryViewDefaults` `failure` layout can tell one declared rejection from another, and a `heading` from the failed route's new `staticData.title`. The default failure screen shows that title as an `h1` above its message when the route declares one.
- `@shivaedev/react`: a `queryRoute` failure handler may be `{ retry: true, show }`, so the route's failure screen offers Retry for a rejection the app declared when reading again can change the answer.
