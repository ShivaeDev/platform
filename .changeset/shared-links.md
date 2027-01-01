---
"@shivaedev/build": minor
"@shivaedev/client": minor
"@shivaedev/kit": patch
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/client`: On Effect UI, `page(path, { linkPreview: { title, description } })` gives a shared link its own words, also behind an address with a parameter such as `/join/:code`. `prerenderApp(app, { picture })` draws the picture of each shared link.
- `@shivaedev/build`: The picture of a shared link can be drawn from Effect UI's elements.

### Fixed

- `@shivaedev/kit`: A `Checkbox` or `Switch` whose hint is `false` or `null` no longer writes that word below it.
- `@shivaedev/kit`: The close button of a dialog that opens inside a sheet from the left stands where it does in any other dialog.
- `@shivaedev/kit`: `Dialog` with `onClose` no longer offers methods such as `class` in its type, because it draws no element of its own.
- `@shivaedev/test-kits`: On Effect UI, "back" works in a story after `page.visits(…)`.
- `@shivaedev/test-kits`: `installedPhone`, `phoneSteps` and `pickFiles` no longer need React in an app on Effect UI.
