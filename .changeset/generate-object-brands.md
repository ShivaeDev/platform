---
"@shivaedev/build": minor
---

### Fixed

- `generate` carries a brand over an object or `unknown`, such as `Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("StoredComputed"))`, `Schema.Unknown.pipe(Schema.brand("Blob"))` or `Schema.Struct({ ... }).pipe(Schema.brand("Price"))`, as the one schema the module's imports export for it, and refuses it with the brand's name when none or more than one matches. It wrote a struct with an `"~effect/Brand"` field for these brands instead, a wire that type-checked but never encoded a real value.
