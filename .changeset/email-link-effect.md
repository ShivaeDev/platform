---
"@shivaedev/test-kits": minor
---

### Breaking

- `emailLink(email)` moves from `@shivaedev/test-kits/email/adapters/inbox.ts` to `@shivaedev/test-kits/email/link.ts` and returns an Effect that fails with the new `MissingEmailLink` error, exported from the same module, instead of returning a string and throwing a plain `Error`. Import it from `@shivaedev/test-kits/email/link.ts`, and replace `emailLink(email)` with `yield* emailLink(email)`, or `Effect.map(mail.nextEmail, emailLink)` with `Effect.flatMap(mail.nextEmail, emailLink)`.
