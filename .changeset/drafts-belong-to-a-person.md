---
"@shivaedev/form": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: Signing out removes everything a person typed into a form, also what they typed before the last page load. So does a page that finds nobody, or somebody else, signed in.
- `@shivaedev/react`: `SessionBoundary` and `SessionApp` keep drafts in the browser by themselves, so delete the `draftPersistence` setup. `maxAgeMs` and `maxBytes` are gone; a draft lives for seven days and holds up to 256 KiB, without the fields that do not fit.
- `@shivaedev/form`: A form stores nothing while nobody is signed in.
- `@shivaedev/form`: A `DraftStorage` of your own needs `keys(start)`, which lists the stored keys that begin with `start`, and its `removeItem` removes without a comparison when `expected` is missing. Under `SessionBoundary`, merge its `DraftStorageProvider` Layer into `persist`.
- `@shivaedev/form`: Drafts that an earlier version stored are not read again, and stay in the browser until the application removes their keys.

### Changed

- `@shivaedev/form`: A draft leaves out a field whose name the log would mask, such as `currentPassword` or `accessToken`, at any depth, also when its schema is plain text.
