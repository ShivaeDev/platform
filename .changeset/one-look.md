---
"@shivaedev/email": minor
"@shivaedev/feedback": patch
"@shivaedev/create-app": minor
---

### Breaking

- `@shivaedev/email`: `mailerLayer` takes your app's look: `mailerLayer({ name, icon, light, dark })`, with the path of a PNG icon and six colours for light and for dark. A new app keeps them in `src/server/mailLook.ts`.
- `@shivaedev/email`: `authEmailQueue` no longer takes a `layout`, and `AuthEmailLayout` and `AuthEmailLayoutParts` are gone. Delete your HTML frame and put its name and colours in the look.

### Added

- `@shivaedev/email`: Every mail of your app, the error and feedback mails included, is one card with your icon, your name, one button and light and dark colours.
- `@shivaedev/email`: A letter takes a `heading`, and a line can start in bold with `{ bold, rest }`.
- `@shivaedev/create-app`: A new app has an icon for its mails at `public/app-icon.png`.

### Changed

- `@shivaedev/feedback`: The feedback mail says that your answer goes to the person who wrote.
