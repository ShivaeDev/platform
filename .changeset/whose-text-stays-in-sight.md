---
"@shivaedev/errors": patch
"@shivaedev/form": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/form`: When somebody else changed a field that the page draws by itself, the question whose to save names the field, such as "Hero image", instead of "something".
- `@shivaedev/kit`: The question whose text to save stays in sight at the bottom of the window while its form is longer than that.
- `@shivaedev/errors`: The log and a failing story no longer mask the word `key` when Effect UI asks for the one that a repeated part is missing.
