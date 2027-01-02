---
"@shivaedev/form": minor
"@shivaedev/kit": minor
"@shivaedev/contract": minor
---

### Added

- `@shivaedev/form`: A form asks for a `Schema.Record`, such as an amount for each item or the opening hours of each day. People add rows, or `.each` draws a field for every key. [How](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/tables.md)
- `@shivaedev/contract`: `isUniqueBy` checks that a part of each item comes only once in a list. The form then offers no answer that another row has, as it does for Effect's `isUnique`.
- `@shivaedev/form`: `suggests` on a text offers names after a sign such as `@` or `[[` while somebody writes.
- `@shivaedev/kit`: `Input` and `Textarea` take `suggests` too.
- `@shivaedev/form`: `readOnly` shows a form's record as words, without a save.
- `@shivaedev/form`: `startAt` opens a page at one field, also inside a row that is folded.
- `@shivaedev/form`: Ctrl+S and Cmd+S save the form, and no longer open the browser's own dialog.
