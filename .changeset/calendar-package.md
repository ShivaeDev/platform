---
"@shivaedev/calendar": minor
---

### Added

- `Calendar` from `@shivaedev/calendar/server/calendar/service.ts` connects a person's Google Calendar to an app. The app reads when they are busy, and puts its own events into a calendar that it makes in their Google account, changes them and takes them away. When the person takes the access away at Google, every call fails with `CalendarAccessLost`. It has never run against the real Google, so connect one account of your own before you offer it to people.
- `fakeGoogleCalendar` from `@shivaedev/calendar/server/fakeGoogleCalendar.ts` stands in for Google in an app's stories.
