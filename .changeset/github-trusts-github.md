---
"@shivaedev/github": minor
---

### Breaking

- The response Schemas no longer cap the length of a login, name, SHA, URL, path or other string that GitHub answers with; the response byte limit bounds the answer. `@shivaedev/github/answerStrings.ts` and its `Login`, `Word`, `Name`, `AuthoredName`, `Url`, `Sha` and `Path` are removed. Use `Schema.String` instead.
- `downloadArtifactArchive` no longer takes `entryLimit` and `compressionRatioLimit`. Remove both. An archive over 10,000 entries, or with an entry that unpacks to more than 100 times its compressed size, is always refused. `totalSizeLimit` and `byteLimit` stay.
- `GitHubArtifactExtractionError` no longer has the reason `"invalid-limits"`. Remove its handling.

### Changed

- `downloadArtifactArchive` checks every entry of an archive before it unpacks the first one.
