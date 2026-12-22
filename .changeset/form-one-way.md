---
"@shivaedev/form": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/form`: `form` no longer takes `requiredMessages`. Give the field's schema the words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter a name" }))`.
- `@shivaedev/form`: `form` no longer takes `checks` and `debounce`. Put a check that asks the server into the field's schema with `SchemaGetter.transformEffect`, or let the save reject the field.
- `@shivaedev/form`: `form` no longer takes `arrayKeys`. Give each row a string or number `id` that no other row has; a rejection follows its row by it.
- `@shivaedev/form`: A form no longer has `choices`, and neither has what `useField` returns. List the choices from the literals of the field's schema, such as `Visibility.literals`.
- `@shivaedev/form`: A form no longer has `omit` and `omitAt`. To let someone clear a value, make the field `emptyAsNull` or save its empty text; `revert` still removes an optional key that was added.
- `@shivaedev/form`: `rejecting` and `RejectField` are gone from `@shivaedev/form/fieldRejection.ts`. Call `submitter.fail(field, message)` in `onSubmit` for the failure that belongs to a field; `useCreate` and `useEditor` place declared field rejections by themselves.
- `@shivaedev/form`: The types `Checks`, `ArrayKeys`, `OptionalKeys` and `OptionalPath` are gone from `@shivaedev/form`.
- `@shivaedev/react`: `useCreate`, `useEditor` and `submission` no longer take `requiredMessages`, `checks`, `debounce` and `arrayKeys`; the notes for `@shivaedev/form` say what to write instead. `CreateOptions` and `EditorOptions` no longer take the save's error and the runtime's error as type arguments.

### Changed

- `@shivaedev/form`: A rejection of a row that has its own `id` moves with the row without being told to.
- `@shivaedev/react`: `useCreate` and `useEditor` place a rejection of a row on that row wherever it moves, by its `id`.
