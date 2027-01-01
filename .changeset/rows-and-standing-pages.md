---
"@shivaedev/client": patch
"@shivaedev/kit": minor
---

### Added

- `@shivaedev/kit`: `Checkbox` and `Switch` take an `icon`, as a `ListRow` does.

### Fixed

- `@shivaedev/kit`: A `Button` in a `List` is a row with its words in the middle. In a dark app its words were dark on dark.
- `@shivaedev/kit`: A `Button` in a `Card` is as wide as its words, as it is everywhere else.
- `@shivaedev/client`: A page with `prerendered: true`, and a page for visitors that shares its address with one for people, stays on the screen until the app knows the person. It was gone for a moment, and the browser jumped to the top.
