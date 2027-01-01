---
"@shivaedev/account": patch
"@shivaedev/identity": patch
"@shivaedev/react": patch
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: A model with both `owner` and `sharedWith` says that the group loses the row when the person deletes their account: `owner(Schema.String, { groupLosesIt: true })`. That is right for a membership or a vote. Where the group still needs the row, such as a loan that is out, take `owner` away, write `Schema.NullOr(Schema.String)`, and in a new migration drop `not null` and change the foreign key to `on delete set null`.

### Changed

- `@shivaedev/sql`: When a call of `makeRepository` does not compile, the first line names the mistake instead of "No overload matches this call".
- `@shivaedev/identity`: `UserDirectory.names` takes null ids, so a column that became null needs no filter, and an open screen hears when somebody it names changes their name or deletes their account.
- `@shivaedev/account`: The download says "Everything that goes with your account, as one file", because what a group keeps is not in it.
- `@shivaedev/react`: The download says "Everything that goes with your account, as one file", because what a group keeps is not in it.
- `@shivaedev/identity`: The message about a column that no deletion reaches first says how to keep the row for others. Tests also name a column with both `not null` and `on delete set null`, which would stop every deletion.
