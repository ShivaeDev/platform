---
"@shivaedev/contract": patch
"@shivaedev/react": patch
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/contract`: Forget the data of a person when the one who acted for them is refused with the app's own error, or when a query answers `Forbidden`. It stayed on the device, and came back after a reload.
- `@shivaedev/react`: An open page of a coach, or of anybody who acts for somebody else, shows the refusal in place of the data once their access has ended. Before, it kept the last answer.
- `@shivaedev/client`: The same for pages on Effect UI.
