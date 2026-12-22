---
"@shivaedev/form": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: Signing out removes everything a person typed into a form with `persistedDraft`, also what they typed before the last page load. So does a page that finds nobody, or somebody else, signed in.
- `@shivaedev/react`: `persistedDraft` takes only a `key`. Replace `persistedDraft: { key, ...persistence }` with `persistedDraft: { key }` and delete the `draftPersistence` setup: `SessionBoundary` and `SessionApp` keep drafts in the browser by themselves. `maxAgeMs` and `maxBytes` are gone; a draft lives for seven days and holds up to 256 KiB.
- `@shivaedev/form`: A form stores nothing while nobody is signed in. A `form` without React passes `persistedDraft: { key, session }`.
- `@shivaedev/form`: `draftSession` moved from `@shivaedev/form/draftSession.ts` to `@shivaedev/form/adapters/draftSession.ts` and takes the result of `draftPersistence` as its second argument. Call its `sweep()` when the session starts.
- `@shivaedev/form`: A `DraftStorage` of your own needs `keys(start)`, which lists the stored keys that begin with `start`, and its `removeItem` removes without a comparison when `expected` is missing. Under `SessionBoundary`, merge its `DraftStorageProvider` Layer into `persist`.
- `@shivaedev/form`: Drafts that an earlier version stored are not read again, and stay in the browser until the application removes their keys.

### Changed

- `@shivaedev/form`: A draft leaves out a field whose name the log would mask, such as `currentPassword` or `accessToken`, at any depth, also when its schema is plain text.
