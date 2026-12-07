---
"@shivaedev/sql": minor
---

### Breaking

- A missing or malformed `COLUMN_ENCRYPTION_KEY` now dies with `ColumnKeyError` instead of failing with it. The `ColumnKey` service's loading Effect no longer has an error type, and `makeRepository`, `makeOrderedChildren` and `RepositoryBuild` of a model with an encrypted field drop `ColumnKeyError` from their error channel, so an operation that builds such a repository as it runs no longer carries it and `shivaedev-build generate` no longer refuses it for failing with a class that is not a Schema error. Sealing or opening an encrypted field without a valid key also dies with `ColumnKeyError` instead of failing with a `SchemaError`. A host whose models declare an encrypted field still refuses to start without the key, now with the defect. Delete any `Effect.orDie`, `catchTag("ColumnKeyError", ...)` or `ColumnKeyError` in a declared error type around a repository build; code that observed the error, such as a startup test, reads it as a defect with `Effect.catchDefect` and `instanceof ColumnKeyError`. A custom `ColumnKey` layer provides an `Effect<Aead.Key<ColumnKeyAlgorithm>>` that dies rather than fails.
