---
"@shivaedev/react": patch
---

### Fixed

- A page that crashes again after Retry is reported to `POST /_platform/errors` once per try under React's `StrictMode` too. It was reported several times.
