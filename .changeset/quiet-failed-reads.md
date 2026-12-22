---
"@shivaedev/react": patch
"@shivaedev/form": patch
---

### Changed

- `@shivaedev/react`: `useAction` with a `run` written inline in the component fails with React's `Too many re-renders` instead of a message of its own.

### Fixed

- `@shivaedev/react`: A refresh that fails shows one notice when several hooks on the page read the same query.
- `@shivaedev/react`: A page whose query fails is no longer reported to `POST /_platform/errors` as a crash. A page that throws an error of its own is reported as before.
- `@shivaedev/form`: A draft whose storage answers late fills in the fields that the person has not typed in since.
- `@shivaedev/react`: A splash screen from `useFirstSettled` inside the router stays until the first page is ready.
