---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `parseSearch` and `stringifySearch` are gone from `SessionApp` and `sessionRouter`. Remove them and the module they came from. The router reads the address as TanStack does, so a value of digits alone, such as `?token=2012`, is a number for an app that passed a parser of its own that read text. Search your client code for `validateSearch` and turn such a value into text where the page wants text: `typeof search.token === "string"` drops it.

### Fixed

- `@shivaedev/react`: the address stays as it was written while no value in it changes, so a signed link still works after the app has opened it.
- `@shivaedev/react`: a notice that the data of a page is gone goes when the page is left, as the notices with Retry do. Deleting the row that is open no longer leaves that notice behind on the next page.
