---
"@shivaedev/native": minor
"@shivaedev/contract": minor
"@shivaedev/react": patch
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/native`: `NoticeHost` offers what the `storeUpdates` part finds in the store, in the notice for a new version. An app with `updates` as well no longer offers the same store build twice. `storeUpdate` and `updateFromStore` from `client/storeUpdate.ts` are gone: delete the component that showed them.
- `@shivaedev/contract`: `NewerPage` also has `hostIsAhead`, which says whether the host already serves a newer page, and `by` can be `"download"` or `"install"`.
- `@shivaedev/test-kits`: `fakeStore` no longer has `downloads(share)`, because no screen shows the progress. Remove the call; `personAccepts()` starts the download and `finishesDownload()` ends it.

### Changed

- `@shivaedev/react`: The notice for a new version also offers an update from the store with Update and, once it is downloaded, Restart.
