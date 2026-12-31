---
"@shivaedev/quality": minor
---

### Breaking

- The rule `boundaries/imported-change-keys` is gone. `invalidateOnCommit` from `@shivaedev/sql` now takes only the keys of a collection, so the compiler refuses a name written as text. Remove the id where your config or baseline names it.

### Changed

- Lint prints once what several findings have in common, with the places below it: `src/AppHeader.tsx:31-35, 37` stands for six findings. An old state of an app with 909 findings took 177,000 characters and now takes 45,000.
