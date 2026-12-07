---
"@shivaedev/contract": patch
---

### Fixed

- A bound query's atom no longer carries every other query's rejections in its failure type. The contract's `$changes` stream declares the union of all its queries' errors, and `BoundQuery.query` added that whole union to each atom, so one query's rejection (such as an `AnswersClosed` on one query) appeared in every query's failure type and forced exhaustive matches to handle it. Each atom now fails with its own rejections plus the subscription's own failures. A `switch` case on an atom's failure for another query's rejection no longer compiles; delete it.
