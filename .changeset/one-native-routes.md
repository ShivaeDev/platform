---
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/native`: `nativeRoutes(nativeApp)` from `server/nativeRoutes.ts` takes the place of `nativeAssociation(nativeApp)` and `nativeUpdates(nativeApp)`. Put it once among the routes of your host and remove the other two.
