---
"@shivaedev/admin": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: a page the viewer may not open always answers TanStack's not-found result, so the route renders the root route's `notFoundComponent` (`SessionApp`'s `notFound`) at its URL, or TanStack's default not-found screen when the app names none. This covers a guard's refusal, a loader or component query that fails with `Forbidden` or `QueryReadDenied`, and a session refreshed without the grant. Signed-out visitors still go to sign-in with their return location. Migration: pass your not-found page as `notFound` to `SessionApp`, and move any wording you kept on the forbidden screen there.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `forbidden` or `hidden`, `sessionRoot` no longer takes `hidden`, and `permissionGuard` no longer takes `hidden`. Migration: delete these props and options.
- `@shivaedev/react`: `Forbidden.ts` is removed. Migration: delete the `Forbidden` import and give the app a `notFound` page instead.
- `@shivaedev/react`: `PermissionBoundary` no longer takes `fallback`; it supplies `useCan()`, reruns the guards when grants change, and catches nothing. A query hook inside it whose query fails with `Forbidden` now throws TanStack's `notFound()` instead of the `Forbidden`, so the router renders its `notFoundComponent` with no error component in between. Migration: delete `fallback`, give a hand-built router's root a `notFoundComponent`, and delete any `Forbidden` branch in a route's `errorComponent`.
- `@shivaedev/react`: `PermissionContext` (`@shivaedev/react/PermissionContext.ts`) no longer carries `fallback`; its value is `{ refused, session }`, where `refused()` throws the router's not-found result. Migration: an app that provides the context itself renders `PermissionBoundary` instead.
- `@shivaedev/react`: `PermissionBoundaryError` is removed. Migration: delete it from `defaultErrorComponent`; a refusal no longer reaches an error component, and a loader of your own throws `notFound()` for a refusal.
- `@shivaedev/react`: query routes no longer take `redirects.refused`. Migration: delete it from the router context and from `queryRoute(..., { redirects })`; the refused route renders its not-found component at its own URL.
- `@shivaedev/react`: `@shivaedev/react/client/adapters/usePermissionFailure.ts` moves to `@shivaedev/react/client/usePermissionFailure.ts`. Migration: change the import path; inside `PermissionBoundary` the hook now throws the router's not-found result for a `Forbidden`.
- `@shivaedev/admin`: the Jobs and Sessions views no longer answer a refused read with their own "Permission required" alert. Inside `PermissionBoundary` the refusal renders the router's not-found page; outside it, the views show the shared refusal wording. Migration: drop any test or copy that looked for those alerts.

### Fixed

- `@shivaedev/react`: the root route from `sessionRoot` (and so `SessionApp`) now only sends signed-out visitors to sign-in and signed-in viewers off guest pages; each top-level route `sessionRouter` builds gets a `beforeLoad` that throws the not-found result for a missing grant, so the root's shell loader still runs and the not-found page renders inside the shell with its data. A marketing route gets no guard; the first routes under it that are not marketing pages get it instead, so a page that needs a grant under a marketing route still answers not found.
