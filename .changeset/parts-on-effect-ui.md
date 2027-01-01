---
"@shivaedev/admin": minor
"@shivaedev/client": minor
"@shivaedev/contract": minor
"@shivaedev/feedback": minor
"@shivaedev/form": minor
"@shivaedev/kit": patch
"@shivaedev/mcp": minor
"@shivaedev/photos": minor
"@shivaedev/react": patch
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/mcp`: The pages where a person connects a program, for apps on Effect UI. `...programRoutes` and `...programPages({ can: ["read your lists"] })` bring both, and `ConnectedPrograms(h)` and `PersonalTokensPanel(h)` go into pages of your own.
- `@shivaedev/feedback`: Feedback for apps on Effect UI. `SendFeedback(h, button)` opens the form, `parts: [feedbackPart]` asks when a page breaks or a button does nothing, and `FeedbackInbox(h)` and `AboutError` are the inbox and what people wrote about an error, for pages of the admin area.
- `@shivaedev/photos`: Photos for apps on Effect UI. `item.photoId.draw("Photo", photoPicker)` asks for one or several in a form, `takesPhoto` sends one with a press, and `Photo(h, alt, photo)` shows it.
- `@shivaedev/client`: One of the `parts` of `sessionApp` may draw something `beside` every page or `besideCrash`, and an app that does not name a contract which its parts need does not compile.
- `@shivaedev/client`: When a button goes away with its own press, the focus goes to what stood beside it.
- `@shivaedev/client`: `send(command)` needs no input for a command that takes nothing.
- `@shivaedev/contract`: A command waits until the photos that it names have arrived.
- `@shivaedev/form`: `{ enter: "saves" }` lets Enter send a text, and `given` hands a field to a component of your own.

### Breaking

- `@shivaedev/photos`: `jpegSize` moved. Import it from `@shivaedev/photos/jpegSize.ts` in place of `@shivaedev/photos/server/jpegSize.ts`.
- `@shivaedev/admin`: On Effect UI, `besideError` is gone. Write a page at `/admin/errors` that draws `ErrorList(h, { beside: AboutError })`.

### Changed

- `@shivaedev/photos`: A photo that no entry has yet stays on the server for eight days instead of one, so that a draft can still be saved after a week.
- `@shivaedev/form`: On Effect UI, a form that starts from a record with an `id` and asks for a photo does not compile until it is handed the photo, and a list that is too long says "Choose at most 6".

### Fixed

- `@shivaedev/photos`: A guest who adds a photo reads that photos need an account.
- `@shivaedev/photos`: Large photos are made small one after the other, so a phone does not run out of memory.
- `@shivaedev/kit`: A dialog closes while a photo in it is still loading.
- `@shivaedev/react`: What one person did last does not go along with the feedback of the next person at the same browser.
- `@shivaedev/test-kits`: The photo picker of a story may be closed without a photo.
