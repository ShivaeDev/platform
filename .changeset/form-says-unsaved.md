---
"@shivaedev/form": minor
"@shivaedev/native": minor
---

### Added

- `@shivaedev/form`: A form on the screen says by itself that it holds unsaved changes. `unsavedWork` from `@shivaedev/form/unsavedWork.ts` is `true` while any form of the page does.

### Breaking

- `@shivaedev/native`: `useUnsavedWork` is gone. A page update waits by itself while a form on the screen holds unsaved changes. Delete `useUnsavedWork(form.dirty)`, and move text that you keep in `useState` into a form. A form in a closed dialog that stays in the page counts too, so discard its text when the dialog closes. An app that called the hook while a command runs deletes that call too, because a running command holds the update by itself.
