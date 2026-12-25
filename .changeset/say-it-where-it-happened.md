---
"@shivaedev/react": minor
---

### Added

- `useFailureWords(cause)` from `@shivaedev/react/client/useFailureWords.ts` gives the words for a failure that you show in place, such as one of a call with `silent: true`. They are the words that the notice would have had. It returns nothing while there is no failure, and nothing for what a form already says beside an input. It replaces `useFailureLayout()({ cause, retry: undefined, retrying: false }).message`.
