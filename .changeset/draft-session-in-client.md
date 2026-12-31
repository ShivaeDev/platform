---
"@shivaedev/client": minor
"@shivaedev/form": minor
"@shivaedev/react": patch
---

### Breaking

- `@shivaedev/form`: What keeps a person's typed text on the device moved to `@shivaedev/client`, so that both view libraries share it. Import `DraftStorage`, `DraftStorageProvider`, `DraftFiles` and `StoredFile` from `@shivaedev/client/DraftStorage`, and `draftSession` and `browserDraftStorage` from `@shivaedev/client/adapters/…`.

### Added

- `@shivaedev/client`: `openDrafts` opens the drafts of a device.

### Fixed

- `@shivaedev/client`: On Effect UI, a command sent with `silent: true` whose component has gone when it fails says so in the corner of the page, with Retry when the server was out of reach.
