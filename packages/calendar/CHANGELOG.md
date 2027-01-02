# Changelog

## 0.3.5 - 2027-01-02

### Changed

- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.3.4 - 2027-01-02

### Changed

- Update `@shivaedev/sql` from 0.81.3 to 0.82.0.

## 0.3.3 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.3.2 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.

## 0.3.1 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.0 to 0.81.1.

## 0.3.0 - 2027-01-01

### Breaking

- `CalendarConnections` and `CalendarSignIns` are plain repositories without operations of their own. Connect, read and end a calendar through `Calendar`.

## 0.2.21 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.2.20 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.4.1 to 0.5.0.
- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.

## 0.2.19 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.28.0 to 0.29.0.

## 0.2.18 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.2.17 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.27.1 to 0.28.0.
- Update `@shivaedev/sql` from 0.78.3 to 0.79.0.

## 0.2.16 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.27.0 to 0.27.1.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.2.15 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.78.1 to 0.78.2.

## 0.2.14 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.
- Update `@shivaedev/sql` from 0.78.0 to 0.78.1.

## 0.2.13 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.2.12 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.2.11 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.2.10 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.

## 0.2.9 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.

## 0.2.8 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.

## 0.2.7 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.74.0 to 0.75.0.

## 0.2.6 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.24.0 to 0.25.0.

## 0.2.5 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.73.0 to 0.74.0.

## 0.2.4 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.23.0 to 0.24.0.
- Update `@shivaedev/sql` from 0.72.1 to 0.73.0.

## 0.2.3 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.

## 0.2.2 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.1 to 0.22.2.
- Update `@shivaedev/sql` from 0.72.0 to 0.72.1.

## 0.2.1 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.2.0 - 2026-12-24

### Breaking

- `CalendarUnavailable`, `CalendarAccessLost` and `CalendarNotConnected` moved from `@shivaedev/calendar/server/failures.ts` to `@shivaedev/calendar/failures.ts`. Change the import. An operation may now fail with them: until now the web build stopped, because the browser's contract reached a `server/` folder. A catch that turned them into another failure only for that reason can go.

## 0.1.1 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.1.0 - 2026-12-24

### Added

- `Calendar` from `@shivaedev/calendar/server/calendar/service.ts` connects a person's Google Calendar to an app. The app reads when they are busy, and puts its own events into a calendar that it makes in their Google account, changes them and takes them away. When the person takes the access away at Google, every call fails with `CalendarAccessLost`. It has never run against the real Google, so connect one account of your own before you offer it to people.
- `fakeGoogleCalendar` from `@shivaedev/calendar/server/fakeGoogleCalendar.ts` stands in for Google in an app's stories.
