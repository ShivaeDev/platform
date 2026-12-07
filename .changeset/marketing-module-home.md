---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: An app with a marketing route at `/` and a top-level module route at `/` no longer stops with TanStack's `Duplicate routes found with id: /` when a signed-out visitor opens it. The signed-out tree now leaves out the module's `/` route, so the visitor gets the marketing home and a signed-in viewer still gets the module's route.
