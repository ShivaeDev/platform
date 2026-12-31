---
"@shivaedev/test-kits": patch
"@shivaedev/build": patch
"@shivaedev/client": patch
"@shivaedev/form": patch
"@shivaedev/test-story": patch
"@shivaedev/create-app": patch
"@shivaedev/platform": patch
---

### Changed

- `@shivaedev/client`: `send` and `sends` need no `failures` for a rejection of a field, such as one made with `fieldRejection`. A button shows its words in the corner of the page.
- `@shivaedev/form`: A record may hold `null` or `undefined` in a field that the command requires and the form asks for. The field starts empty.
- `@shivaedev/test-story`: `focus` and `blur` of a screen take `{ name, role }` too, such as the slider of a chart.
- `@shivaedev/platform`: The guide to pages shows how to split a view into functions and how to name the type of a row.
- `@shivaedev/create-app`: Pages of a new app and of `resource` start closer to the menu on a phone.

### Fixed

- `@shivaedev/build`: An operation that returns one of two objects written in place, such as `{ state: "open", name }` or `{ state: "over", why }`, no longer counts as stale after every `generate`.
- `@shivaedev/test-kits`: `settle()` waits for the queries of a page that a visitor sees, and a second window in one story no longer shares the ids of its fields with the first.
