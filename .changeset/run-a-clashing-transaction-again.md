---
"@shivaedev/sql": patch
---

### Changed

- `transact` runs its work once more when somebody else changed the rows underneath: a value that was just taken, a row that is gone, a deadlock. The second person then gets the application's own answer instead of "internal server error". A clash that is still there the second time fails as before, and an error of your own never runs again. A call to another service inside `transact` can therefore happen twice; make it after the transaction, or enqueue a job.
