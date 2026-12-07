---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: The Biome preset turns on `noUnsafeReturn`, which reports a function that returns an `any` value such as `JSON.parse`'s result. Decode the value with Effect Schema instead, for example `Schema.decodeUnknownSync(Schema.fromJsonString(Shape))(text)` against the shape the function promises, or `Schema.fromJsonString(Schema.Unknown)` when callers only compare the whole value.
