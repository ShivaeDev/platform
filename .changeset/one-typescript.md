---
"@shivaedev/build": patch
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: TypeScript 7 has one name. A repository with a rule of its own replaces `@typescript/native/ast` with `typescript/ast` and `@typescript/native/sync` with `typescript/sync`, and declares `typescript` 7.1.2 in place of `@typescript/native`.

### Changed

- `@shivaedev/build`: It depends on `typescript` in place of the alias `@typescript/native`.
