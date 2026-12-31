---
"@shivaedev/push": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/push`: Run `pnpm migrate` for the new column `silent` of `push_choices`.
- `@shivaedev/native`: `NotificationSection` lets a person choose "With sound", "Silent" or "Off" for each kind of news. A test that pressed the switch of a kind selects in the list of that name instead. A kind with `urgency: "quiet"` keeps its switch.

### Added

- `@shivaedev/push`: A person's choice to hear nothing of a kind works on both phones. An installed app from before this version still rings.
- `@shivaedev/react`: `SettingsChoice` from `@shivaedev/react/client/settingsRows.ts` is the row for a setting with a few values.
