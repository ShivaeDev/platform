---
"@shivaedev/react": patch
"@shivaedev/form": patch
---

### Fixed

- A refresh that fails shows one notice when several hooks on the page read the same query.
- A page whose query fails is no longer reported to `POST /_platform/errors` as a crash. A page that throws an error of its own is reported as before.
- A draft whose storage answers late fills in the fields that the person has not typed in since.
- A splash screen from `useFirstSettled` inside the router stays until the first page is ready.
