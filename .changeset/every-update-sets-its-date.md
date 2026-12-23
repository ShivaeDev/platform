---
"@shivaedev/sql": minor
---

### Breaking

- An `update` or `updateVoid` of a whole row always sets a field such as `Model.DateTimeUpdateFromDate` to now, also when the row was read before and still holds its old time. The type no longer accepts such a field written out by hand. To store a time of your own, name the field in `columns`.

### Fixed

- An `upsert` or `upsertMany` that changes a row sets such a field to now, also when `updateColumns` does not list it. A listed one still takes the value from the row that comes in.
- Two migrations with the same number are both named in the message, also when they come from two modules.
