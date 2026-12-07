---
"@shivaedev/react": minor
---

### Added

- `SessionApp` and `sessionRouter` take `routeTree`, the tree TanStack's router plugin generates, when the app's `routes/__root.tsx` exports `Route = sessionRoot({ notFound })`. The router serves the file routes beside the connection's module routes and `home`, guards them through their `staticData` as it guards module routes, and renders signed-in file routes inside the shell with its data. `SessionRouter<typeof app, typeof routeTree>` types links to both kinds of route. `hidden` and `notFound` beside `routeTree` are a type error, and a tree whose root `sessionRoot` did not make, or a file route on a path a module route also serves, stops the app where it is built.

### Breaking

- `sessionRoot` takes only `hidden` and `notFound`: the router names the signed-in shell query in its own context and the root loads it from there, so one root serves both session states and an app's file root. Drop `modules` and `signedIn` from `sessionRoot` calls; the root still loads the shell of the router that serves it.
