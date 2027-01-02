---
"@shivaedev/form": minor
"@shivaedev/kit": minor
---

### Breaking

- `@shivaedev/form`: A page that hands a form the `id` of a record hands over every field of the command, because a save emptied the ones it had forgotten. The compiler names them. Add them to the record, or write `coachId: undefined` where the record has no such field.
- `@shivaedev/form`: A form that nobody can save doesn't compile: end the view with `save("Save")` or `autosave()`.
- `@shivaedev/form`: `AtomRegistry.layer` stands once where the app is mounted, beside `formLayer`. An app on the whole of Platform has it already.

### Added

- `@shivaedev/form`: `form(api.sessions.save)` draws every field of the command and a button to save. In a view, `rest({ … })` draws what the view doesn't place, and takes what is different about one. [How](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/draws-itself.md)
- `@shivaedev/form`: A field without a label is called by `annotateKey({ title })` in the schema, else by its name. Its `description` there is the hint.
- `@shivaedev/form`: `from(query, pairs)` gives a field its choices from the server when the field is drawn, also in a row.
- `@shivaedev/form`: `forms(picks(ClientId, …))` says once how a client is picked, for every form of the app.
- `@shivaedev/form`: `follows` is what stands in a field until somebody types there.

### Changed

- `@shivaedev/kit`: In a form, short numbers and times that follow each other share a line, and the name of a group is bolder than the labels in it.

### Fixed

- `@shivaedev/form`: What somebody set in an app's own control is no longer sent once that field has left the screen.
