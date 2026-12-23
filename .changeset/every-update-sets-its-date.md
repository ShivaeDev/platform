---
"@shivaedev/sql": minor
---

### Breaking

- An `update` or `updateVoid` of a whole row always sets a field such as `Model.DateTimeUpdateFromDate` to now, also when the row was read before and still holds its old time. The type no longer accepts such a field written out by hand. To store a time of your own, name the field: `books.update({ id, updatedAt }, { columns: ["updatedAt"] })`.
- **The compiler does not report this one:** an `upsert` or `upsertMany` whose `updateColumns` leaves such a field out used to keep the stored time, and now sets it to now. A field that is listed still takes the value of the row that comes in.

### Fixed

- Two migrations with the same number are both named in the message, also when they come from two modules.
