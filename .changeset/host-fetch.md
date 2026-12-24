---
"@shivaedev/contract": minor
---

### Added

- `hostFetch` from `adapters/hostFetch.ts` calls one of the host's own addresses beside the calls, such as a file. It sends the session as the calls do: with the cookie from the host's own page, and with the stored credential from an installed app.

### Breaking

- `adapters/sendErrorReport.ts` moved to `sendErrorReport.ts`, and `reportCredential` from `reportCredential.ts` is now `hostCredential` from `hostCredential.ts`. Change the imports.
