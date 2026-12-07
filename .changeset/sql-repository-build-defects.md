---
"@shivaedev/sql": minor
---

### Breaking

- Building a repository whose model and options disagree now dies with `BucketRegistrationError`, `ServerOnlyKeyError`, `EncryptedKeyError` or `OwnerFieldError` instead of failing with them, so `makeRepository` and `makeOrderedChildren` keep them out of the error channel. An operation that builds a repository as it runs no longer carries them, and `shivaedev-build generate` no longer refuses it for failing with classes that are not Schema errors. The `RepositoryBuildError` type is removed. Delete any wrapper that turned these errors into defects, such as an `Effect.orDie` or a `catchTag` around a repository build; a test that observed one of them reads it as a defect, for example with `Effect.catchDefect` and `instanceof BucketRegistrationError`. A model with an encrypted field still fails with typed `ColumnKeyError` when its column key is missing or malformed.
