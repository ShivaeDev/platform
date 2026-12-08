---
"@shivaedev/react": patch
---

### Changed

- `useFailureWording` shows the `message` of a rejection the app declared, as it already did for a shared request rejection, so an app's failure renderer needs no wrapper of its own. A route's failure screen does the same for a declared rejection its handlers do not word, where it showed the failure host's `"unexpected"` words before. A rejection without a message still gets the failure host's wording.
