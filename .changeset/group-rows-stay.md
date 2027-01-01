---
"@shivaedev/sql": minor
---

### Breaking

- A model with both `owner` and `sharedWith` says that the group loses the row when the person deletes their account: `owner(Schema.String, { groupLosesIt: true })`. That is right for a membership or a vote. Where the group still needs the row, such as a loan that is out, take `owner` away, make the column nullable, and change its foreign key to `on delete set null` in a new migration.
