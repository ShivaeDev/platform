---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: a page the viewer may not open always answers TanStack's not-found result, so the route renders the root route's `notFoundComponent` (`SessionApp`'s `notFound`) at its URL, or TanStack's default not-found screen when the app names none. This covers a guard's refusal, a loader or component query that fails with `Forbidden` or `QueryReadDenied`, and a session refreshed without the grant. Signed-out visitors still go to sign-in with their return location. Migration: pass your not-found page as `notFound` to `SessionApp`, and move any wording you kept on the forbidden screen there.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `forbidden` or `hidden`, `sessionRoot` no longer takes `hidden`, and `permissionGuard` no longer takes `hidden`. Migration: delete these props and options.
- `@shivaedev/react`: `Forbidden.ts` is removed. Migration: delete the `Forbidden` import and give the app a `notFound` page instead.
- `@shivaedev/react`: `PermissionBoundary` no longer takes `fallback`; it supplies `useCan()` and reruns the guards when grants change, and catches nothing. `PermissionBoundaryError` now answers a `Forbidden` with TanStack's not-found result and rethrows any other error. Migration: delete `fallback`. A router built by hand keeps `PermissionBoundaryError` as its `defaultErrorComponent`, and its `notFoundComponent` renders refused pages.
- `@shivaedev/react`: query routes no longer take `redirects.refused`. Migration: delete it from the router context and from `queryRoute(..., { redirects })`; the refused route renders its not-found component at its own URL.
