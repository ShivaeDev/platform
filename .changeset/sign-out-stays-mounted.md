---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: `SessionBoundary` keeps the signed-in tree mounted while a sign-out request is pending, so the control that started it can show `useSignOut`'s `pending` as a busy state. A refused sign-out leaves the tree in place instead of remounting it and reloading its routes. The tree still unmounts once the request succeeds and stays held until the session clears.
