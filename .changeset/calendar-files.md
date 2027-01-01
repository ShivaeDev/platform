---
"@shivaedev/calendar": minor
"@shivaedev/client": patch
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/calendar`: `Calendar.put` takes `when: { start, end }` in place of `start` and `end` beside the title, and a number as an id says what it counts, such as `booking-7`. Import the type `CalendarEvent` from `@shivaedev/calendar/CalendarEvent.ts`. An event that you have put under a bare number stays in the calendar: `remove` still takes it away under its old id.

### Added

- `@shivaedev/calendar`: `calendarLink(event)` is the address of a link that adds an event to the calendar on somebody's phone or computer. `calendarFile(events)` answers a route of your own with such a file, for a link in a mail.
- `@shivaedev/calendar`: An event in Google Calendar can take whole days and a place.
- `@shivaedev/server`: Every app answers the links that `calendarLink` makes.

### Fixed

- `@shivaedev/client`: A link to an address under `/api/` opens it. Before, the app showed its page for a missing address unless the link had `download`.
