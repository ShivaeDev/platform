---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `useDeployUpdate` and `useUpdateBlocker` from `@shivaedev/react/client/adapters/useDeployUpdate.ts` are removed. Read `useAtomValue(update.state)` for `available` and `version`, and call `update.reload` from the reload control.
- `@shivaedev/react`: `deployUpdate` from `@shivaedev/react/client/deployUpdate.ts` no longer takes `activate`, and returns only `{ state, reload }`: `activation`, `controller`, `block` and `state.blocked` are gone, and it has no type parameter. Delete `activate`, write `ReturnType<typeof deployUpdate>` without one, and reload from the application's own control when `available` turns `true`.
- `@shivaedev/react`: `useUndoableChange` from `@shivaedev/react/client/useUndoableChange.ts` is removed. Dispatch the command with `useAction` and publish the Undo from its `notices.onSuccess` descriptor, whose `action.run` sends the inverse payload with the returned `version` as `expectedVersion`.
- `@shivaedev/react`: `useNewId` from `@shivaedev/react/client/adapters/useNewId.ts` is removed. Generate the id inside the Effect that needs it with `SecureRandom.uuidV4()` from `effect/crypto`.
- `@shivaedev/react`: `usePromiseAction` from `@shivaedev/react/client/adapters/usePromiseAction.ts` is removed. Wrap the call in `Effect.tryPromise` inside an `Atom.fn` atom created once in the application's own `adapters/` module, and pass that atom to `useAction`.
- `@shivaedev/react`: `authQuery` from `@shivaedev/react/client/authQuery.ts` is removed. Build the same atom family directly: `Atom.family((input) => Atom.make(read(input)))` from `effect/reactivity/Atom`, where `read` is identity's `authQuery` reader, and render it with `useQuery`.
- `@shivaedev/react`: `QueryViewDefaults`, `QueryViewRenderers` and `defaultQueryViewRenderers` from `@shivaedev/react/client/QueryView.ts` are removed. Pass `loading` and `failure` to each `QueryView` that needs its own layout; without them it shows the package's default.
- `@shivaedev/react`: `useQuery` no longer takes `notice`, and `QueryOptions` from `@shivaedev/react/client/resultState.ts` has no type parameter. Delete the option: a plain query's failure shows in its `QueryView`, and a route's loaded query, `useLoaderQuery` or an editor publishes its failed refreshes through `failures` or `queryFailures`.
- `@shivaedev/react`: `SessionBoundary` no longer takes `queryRetention`. Delete the prop; query retention keeps its fixed policy of five minutes, 100 idle results and about 5 MB stored.
- `@shivaedev/contract`: the `queryRetention` atom and the `QueryRetentionOptions` type from `@shivaedev/contract/queryRetention.ts` are removed, so `capacity`, `timeToLive` and `storedBytes` can no longer be set and retention can no longer be turned off. Delete any `registry.set(queryRetention, …)`: idle query results are kept for five minutes, at most 100 per registry, and at most 100 results and about 5 MB of them are stored with `persist`.
- `@shivaedev/react`: `SessionApp`, `sessionRouter` and the `SessionRouting` type no longer take `onCatch`, because the session router now reports each error a route's error boundary catches to `appHost`'s `POST /_platform/errors` route itself, as `useBrowserErrors` reports uncaught ones. Delete `onCatch` and your re-dispatch helper.
- `@shivaedev/react`: `permissionGuard` from `@shivaedev/react/adapters/permissionGuard.ts` no longer takes `origin`. Delete the option: a guest page's `returnTo` is followed only when it is a path on the app, and any absolute URL, the app's own origin included, lands on `/`, as it already did for a guard built without `origin`. Under `SessionApp` this now holds too.
- `@shivaedev/react`: `browserTracing` from `@shivaedev/react/client/adapters/browserTracing.ts` no longer takes `serviceVersion`. Delete the option; browser spans name only their `serviceName`.
- `@shivaedev/react`: `browserTracing` no longer takes `exportInterval`. Delete the option; browser spans export on Effect's default interval and whenever the page hides.
