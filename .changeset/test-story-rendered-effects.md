---
"@shivaedev/test-story": minor
---

### Breaking

- `render` from `@shivaedev/test-story/client/adapters/react.ts` returns an Effect that needs a `Scope` instead of a Promise, and the scope unmounts the view when it closes. Replace `yield* Effect.acquireRelease(Effect.promise(() => render(node)), (view) => Effect.promise(view.unmount))` with `yield* render(node)`.
- `Rendered.render(node)` returns an Effect instead of a Promise: replace `yield* Effect.promise(() => view.render(node))` with `yield* view.render(node)`, and `await view.render(node)` inside an async block with a `yield*` in an Effect.
- `Rendered.unmount` is an Effect instead of a function that returns a Promise: replace `Effect.promise(view.unmount)` and `await view.unmount()` with `yield* view.unmount`. It is idempotent, so a kit that unmounts mid-story can still let the scope release the view. The `unmount` of `mountApp`'s result changes the same way.
- `renderScoped` is removed from `@shivaedev/test-story/client/adapters/react.ts`, because `render` now renders in the current Scope and unmounts when it closes. Replace `yield* renderScoped(node)` with `yield* render(node)`.

### Added

- `Rendered.render(node, { transition: true })` renders inside React's `startTransition`.
- `act(effect)` from `@shivaedev/test-story/client/adapters/react.ts` runs an Effect inside React's `act`.
