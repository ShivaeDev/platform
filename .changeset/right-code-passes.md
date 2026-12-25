---
"@shivaedev/quality": patch
---

### Changed

- `tests/spec-helpers` keeps a helper that only builds data out of its arguments, takes something with a getter, or finds an element of the page: `screen.getByRole("button", { name })`. A helper that assigns, counts up or deletes is refused in every spelling.
- `manifests/exports-shape` accepts the single entry `"./*": "./*"` in a private package that has no `src/` folder.
- `useBaseline` accepts CSS that a browser can skip without harm: `text-wrap: pretty`, `resize`, `overscroll-behavior` and system fonts such as `ui-monospace`.
