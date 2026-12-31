---
"@shivaedev/quality": minor
---

### Breaking

- In `makeRuleStory`, `refusal(rule, entries)` takes the place of `checkOutcome` and `failureMessage`. It answers with the reason why a check could not run, or `"none"`.
- `testing/assertThat.ts` is gone. Write `expect(yield* marked()).toEqual(SHOP)` instead of `yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP))`, and use the `expect` of Vitest instead of `withMatchers`.
