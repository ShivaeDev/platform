---
"@shivaedev/identity": minor
---

### Added

- `AccountClock.days(account, { from, to })` returns a window of the account's logical days with each day's UTC bounds, and `table(alias)` hands those bounds to SQL as a typed `values` fragment, so a trend query groups a `timestamptz` column by the same logical day `logicalDay` answers, including across DST changes, without re-reading the timezone or the day start. A window over 366 days or running backwards fails with the new `DayWindowLimit`.
