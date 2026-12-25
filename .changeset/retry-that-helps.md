---
"@shivaedev/react": patch
---

### Changed

- `QueryView` offers no Retry beside a failure that a second read cannot change, such as a `NotFound`. Pages and notices already left it out.
- An action whose `run` takes no input starts with `dispatch()`. It asked for `dispatch(undefined)`.
