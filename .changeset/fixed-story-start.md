---
"@shivaedev/test-kits": minor
---

### Breaking

- The stories of `appTestDatabase` start on 14 October 2026 at 12:00 UTC and no longer at the moment of the run, and JavaScript's `Date` follows the story's clock, so a story gives the same result at every hour. Remove a `clock` line and a `withControlledDate` that your kit added for this. A story that expects today's date reads it from the kit's `clock`. A query that compares with SQL's `now()` takes the time from Effect's clock instead.
