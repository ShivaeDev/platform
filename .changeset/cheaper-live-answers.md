---
"@shivaedev/contract": minor
"@shivaedev/identity": patch
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/contract`: `subscribe` and `newAnswers` answer with the JSON of a query and need `Digest` from Effect. Only who builds a host by hand notices: give its server the group from `encodedAnswers`, and provide `NodeCrypto.layerDigest`.

### Changed

- `@shivaedev/identity`: open pages that hear of a change at the same moment look up their sessions together, with one question to the database. Each answer still waits for a look-up of its own moment, so whoever signed out or was removed gets nothing more.
- `@shivaedev/server`: a live answer costs less than half of the processor time it did, measured with 100 pages on one list. Short messages are packed and unpacked at once.
