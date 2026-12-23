---
"@shivaedev/contract": minor
"@shivaedev/form": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: Every form of `useEditor` and `useCreate` keeps what a signed-in person typed over a reload, without an option. Delete `persistedDraft` from every call. Then ask one question for each form: does it stand for one record? If so, put the id of that record into `fixed`, or the text begun for one record shows up in the form of another.
- `@shivaedev/react`: An operation made by hand for `useEditor` or `useCreate` needs a `name`, under which the text is kept. `{ ...client.save, run }` has the name of its command already.
- `@shivaedev/react`: `fixed` says what the form is for, and the new `input` adds what is made at the moment of saving. Move ids and versions that a wrapped `run` made into `input`.
- `@shivaedev/form`: `usePersistedDraft`, `@shivaedev/form/unsavedWork.ts` and `@shivaedev/form/adapters/draftPersistence.ts` are gone. A form made with `form` keeps nothing; use `useEditor` or `useCreate`.
- `@shivaedev/native`: A page update no longer waits for text in a form, because the text is there again after the restart. `waitsFor` is `"saving"` or `"nothing"`; delete the words for `"typing"`. Text kept outside `useEditor` and `useCreate` is lost in a restart.

### Changed

- `@shivaedev/form`: A field that cannot be stored, such as a picked photo, no longer keeps the other fields out of the draft.

### Added

- `@shivaedev/react`: `useEditor` and `useCreate` take `onSuccess`, which means the same as in `useAction`, and `input`, which makes the payload once for each press.
- `@shivaedev/contract`: A bound command has the `name` of its operation.
