# Changelog

## 0.1.1 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.1.0 - 2026-12-24

### Added

- `Calendar` from `@shivaedev/calendar/server/calendar/service.ts` connects a person's Google Calendar to an app. The app reads when they are busy, and puts its own events into a calendar that it makes in their Google account, changes them and takes them away. When the person takes the access away at Google, every call fails with `CalendarAccessLost`. It has never run against the real Google, so connect one account of your own before you offer it to people.
- `fakeGoogleCalendar` from `@shivaedev/calendar/server/fakeGoogleCalendar.ts` stands in for Google in an app's stories.
