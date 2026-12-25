---
"@shivaedev/contract": minor
---

### Breaking

- An operation's `rejections` takes tagged error classes only. Write `class Missing extends Schema.TaggedError<Missing>()("Missing", { id: Schema.Number }) {}` and `rejections: { Missing }` in place of `rejections: { Missing: { id: Schema.Number } }`.
- An operation has no `reject` and no `Rejection` any more. Write `yield* new Missing({ id })` in place of `yield* operation.reject.Missing({ id })`.
