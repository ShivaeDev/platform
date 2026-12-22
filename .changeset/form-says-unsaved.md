---
"@shivaedev/form": minor
"@shivaedev/native": minor
---

### Added

- `@shivaedev/form`: A form on the screen says by itself that it holds unsaved changes. `unsavedWork` from `@shivaedev/form/unsavedWork.ts` is `true` while any form of the page does.
- `@shivaedev/native`: A page update waits while a form on the screen holds unsaved changes, without a call by the app. Delete `useUnsavedWork(form.dirty)`; the hook stays for text that no form holds. A form counts also when a condition hid it from `useUnsavedWork`, such as in a closed dialog that stays in the page, so discard its text when the dialog closes.
