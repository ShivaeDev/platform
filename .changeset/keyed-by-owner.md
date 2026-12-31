---
"@shivaedev/create-app": patch
---

### Changed

- `create-app resource` keys its table by `["id", "userId"]`, so code that reads, changes or deletes a row without saying whose it is does not compile. Modules that you have stay as they are. To get the same there, pass `idColumn: ["id", "userId"]` to `makeRepository`, and give the `collection` the id `Schema.String`.
