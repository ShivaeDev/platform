---
"@shivaedev/client": minor
"@shivaedev/form": minor
"@shivaedev/kit": minor
---

### Added

- `@shivaedev/form`: `form` from `@shivaedev/form/ui/form.ts` makes a form for Effect UI out of a command. The view names the fields and their words; the schema decides the controls, what is valid and what is sent. See [its page](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/effect-ui.md).
- `@shivaedev/kit`: `Stack` and `Row` lay out fields below and beside each other.

### Fixed

- `@shivaedev/client`: `Story.explore` can finish with a component that `sends` a command, and a failure without words that comes after its component has gone says that something went wrong instead of nothing.
