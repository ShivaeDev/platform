---
"@shivaedev/admin": minor
---

### Breaking

- `@shivaedev/admin`: `client/timestampText.ts`: `DateDisplay` is removed and `timestampText(time)` takes no second argument; it writes the time in the runtime's locale and time zone. Drop the argument.
- `@shivaedev/admin`: `client/UsersView.ts`: `UsersViewProps` no longer has `locale`, `timeZone` or `roleLabels`; times show in the browser's locale and time zone, and the role cell and role select show each role's key. Delete the three props.
- `@shivaedev/admin`: `client/SessionsView.ts`: `SessionsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `@shivaedev/admin`: `client/JobsView.ts`: `JobsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
