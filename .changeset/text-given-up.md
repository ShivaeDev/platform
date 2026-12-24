---
"@shivaedev/react": minor
---

### Added

- `useCreate` and `useEditor` take `keepText: true`, for a form that people leave half written on purpose, such as a chat message. What was typed is there again when they come back.

### Breaking

- Text in a form of `useCreate` or `useEditor` goes when the person leaves the form without saving: they close its sheet, open another page or another record. Until now it came back when they opened the form again, and one press on Save could store what they had given up. Text still survives a reload, a closed tab, a crashed page and a refused save.
  - Delete what the app wrote for this, such as a hook that calls `revert` when a sheet closes, and `revert` on a Cancel button that also takes the form off the screen. A form that stays on the page while its dialog is closed still needs its `revert`, or moves into the dialog.
  - Add `keepText: true` to the forms that should wait for their writer, such as a message, a note or an editor on a page of its own. Go through them before you update, because without it a click on another page now discards what was typed there.
