---
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-kits`: Stories about photos have a kit. `photoPicker` chooses photos in a field of the page, `sentPhoto(visitor)` sends one and returns its id, and `samplePhoto` is a real JPEG. An app can delete its own canvas, file picker and upload.

### Breaking

- `@shivaedev/test-story`: `domFetch` is an Effect: write `const fetch = yield* domFetch(baseUrl)`. Until the story ends, the page's global `fetch` also reaches that host with its cookies, by a path too, so an app can delete one of its own. Only a request that brings a `cookie` header goes out as it is.
- `@shivaedev/test-story`: `domPage` is gone, because `domFetch` does its job. Write `yield* domFetch(url)` and take `pending` from what it returns.
