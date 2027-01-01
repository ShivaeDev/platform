---
"@shivaedev/identity": minor
"@shivaedev/server": minor
"@shivaedev/build": minor
"@shivaedev/sql": patch
---

### Breaking

- `@shivaedev/server`: `accountHandOver: FlatHandOver` in a registration becomes `beforeAccountDeletion: handOver`, a function of the person's id. Delete the service around it and its layer, because the function may use everything that the registrations provide.

### Added

- `@shivaedev/identity`: `todayIn(zone)` from `server/todayIn.ts` answers the day at a place, such as a flat or a studio, and an open page reads again when that day is over. `accountDays`, `momentOfClock` and `clockOfMoment` take such a zone too, and `mondayOf` in `day.ts` names a week.
- `@shivaedev/build`: A query may answer a `DateTime.TimeZone.Named`.

### Fixed

- `@shivaedev/identity`: The log names the hand-over whose statement the database refused, with its file and line. A guest whose hand-over fails no longer keeps the guests after them from being erased.
- `@shivaedev/sql`: `transact` tries again after a deadlock that the code inside died of, so an account is deleted also when somebody else changes the group in the same moment.
