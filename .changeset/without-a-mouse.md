---
"@shivaedev/client": patch
"@shivaedev/form": patch
"@shivaedev/kit": patch
"@shivaedev/table": patch
---

### Changed

- `@shivaedev/form`: The sentence below a field no longer has `role="alert"`, because the form already tells it to a screen reader. A test that looks for the role finds the sentence by its words or as the field's description.

### Fixed

- `@shivaedev/client`: The focus stays at the start of a page that has just opened, and no longer jumps to a control further down.
- `@shivaedev/form`: A screen reader hears each mistake and each save once, and hears a new mistake after a save that was refused.
- `@shivaedev/kit`: Deleting something that leads to another page no longer puts the focus into a field there, which opened the keyboard on a phone.
- `@shivaedev/kit`: A pressed button and the current tab stand out when the system forces its own colors.
- `@shivaedev/table`: An open filter list closes when the keyboard leaves it, so it no longer covers the headings.
- `@shivaedev/table`: The word in the empty search box is as easy to read as in other fields.
