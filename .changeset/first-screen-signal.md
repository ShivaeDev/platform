---
"@shivaedev/react": minor
"@shivaedev/contract": minor
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/react`: `useFirstSettled()` and `@shivaedev/react/RouterProvider.ts` are gone. Remove the screen that waited for the hook: a page from `queryRoute` opens with its data, and `QueryView` shows the loading state of every other query. Import `RouterProvider` from `@tanstack/react-router`; it takes the same props. Search for `useFirstSettled` and `react/RouterProvider` to find both.
- `@shivaedev/contract`: The client activity has no `firstSettled` and no `rendered`, and `@shivaedev/contract/warmQueries.ts` is gone. Remove `firstSettled` from an activity state that a test writes by hand. The `warm` list of `SessionBoundary` works as before.
- `@shivaedev/quality`: `imports/runtime` accepts `RouterProvider` from `@tanstack/react-router`. Remove the exceptions you made for it.
