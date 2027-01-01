---
"@shivaedev/identity": patch
"@shivaedev/sql": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/sql`: A model with both `owner` and `sharedWith` says that the group loses the row when the person deletes their account: `owner(Schema.String, { groupLosesIt: true })`. That is right for a membership or a vote. Where the group still needs the row, such as a loan that is out, take `owner` away, write `Schema.NullOr(Schema.String)`, and change the foreign key to `on delete set null` in a new migration.
- `@shivaedev/test-kits`: `startedHost` also refuses a column that becomes null when a person deletes their account although the model or the table does not allow null. Before, one deletion made every list with that row fail. Write `Schema.NullOr` in the model and take `not null` away in a new migration.

### Changed

- `@shivaedev/sql`: When a call of `makeRepository` does not compile, the first line names the mistake instead of "No overload matches this call".
- `@shivaedev/identity`: The message about a column that no deletion reaches first says how to keep the row for others.
