---
"@shivaedev/contract": patch
"@shivaedev/client": patch
"@shivaedev/form": patch
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/contract`: When several operations have a stale generated file, the first line of the error says to run `pnpm generate` and names them, instead of printing the types of the whole module.
- `@shivaedev/client`: A mistake in a page is no longer reported a second time in `src/client/main.ts`, where the message did not say what was wrong.
- `@shivaedev/form`: A field that the model no longer has is reported where the payload takes it, and not once more by every form that shows it.
- `@shivaedev/server`: A mistake in an operation is no longer reported a second time in `src/server/main.ts`.
