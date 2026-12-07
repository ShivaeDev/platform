---
"@shivaedev/form": patch
---

### Fixed

- An optional `Schema.Redacted` field (`Schema.optional(Schema.Redacted(...))`) binds through `useField` as its plain value like a required one, so the form state and submission hold it `Redacted`.
- A persisted draft leaves out an optional Redacted field and a Redacted field inside a `Schema.NullOr` struct, and restoring the draft puts them back at their `initialValues`.
