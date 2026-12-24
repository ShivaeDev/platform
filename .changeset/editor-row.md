---
"@shivaedev/react": minor
---

### Added

- `useEditor` takes a record that is already on the screen, such as one row of a list: `useEditor(client.editItem, { fixed: { itemId: item.id }, row: item })`. Its `form` is there at once, and `fixed` names the record. Delete an atom that you derived from a list only to open one item of it.

### Fixed

- `useEditor` with a query goes by `fixed` too. Text half typed for one item of a list appeared in the form of another item when both forms read the same list, and a save changed the wrong one. A `fixed` that changes now starts a new form, so a version that changes meanwhile belongs in `input`.

### Breaking

- The type `EditorOptions` no longer holds `query`, so it loses the type parameters of the query's row and its error: write `EditorOptions<Fields, Saved, Services>`. Calls of `useEditor` stay as they are.
