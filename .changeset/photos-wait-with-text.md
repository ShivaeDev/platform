---
"@shivaedev/contract": minor
"@shivaedev/form": minor
"@shivaedev/photos": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/photos`: Keep the photos that somebody chose with the text of the form, also after leaving the form or closing the app, until they are sent or removed: pass `attachments: { photos }` and `keepText: true` to `useCreate` or `useEditor`.
- `@shivaedev/react`: Keep any file with a form's text, such as a voice recording, with `useAttachments` and the option `attachments` of `useCreate` and `useEditor`.
- `@shivaedev/form`: Store files beside a draft, under the same owner and with the same end.
- `@shivaedev/contract`: Open one store of the browser's IndexedDB as an Effect with `indexedStore`.

### Breaking

- `@shivaedev/photos`: `photoDraft` is gone. Call `usePhotos()` and pass its result to the form as `attachments: { photos }` with `keepText: true`; `onSuccess: photos.clear` is no longer needed.
- `@shivaedev/react`: `submission` moved from `@shivaedev/react/submission.ts` to `@shivaedev/react/client/submission.ts`.
- `@shivaedev/form`: `DraftPersistence` needs `files`, the place where the files of a draft are stored. An app that uses `useCreate` and `useEditor` changes nothing.
