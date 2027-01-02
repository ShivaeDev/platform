---
"@shivaedev/client": patch
"@shivaedev/form": minor
"@shivaedev/kit": patch
"@shivaedev/native": minor
"@shivaedev/table": minor
---

### Added

- `@shivaedev/form`: A list of structs in a command takes its rows from an Excel or CSV file: `club.members.fromFile("Your list", (member) => [member.name("Name"), member.feeCents("Fee", euros)])`. The form finds the headings, asks for what the file leaves open, and says which lines need a repair. Beside it stands a template to download, which says what goes into each column and checks the lines in Excel. The new guide [Lists from Excel](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/spreadsheets.md) has the rest.
- `@shivaedev/table`: `downloads: true` puts a button above a table that saves its rows for Excel, as they are searched and sorted.
- `@shivaedev/native`: What an app downloads opens the phone's share sheet. Until now a download in the installed app did nothing. Android needs a new build of the app for it.
