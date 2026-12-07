---
"@shivaedev/react": minor
---

### Breaking

- `useLeaveSession()` now returns `leaving(effect)`, which marks the history entry before `effect` runs and clears the mark if it fails, so a session check that finds the session ended before the request answers still lands on `/` (or on sign-in with nothing to return to when `/` needs a session) even though that ending interrupts the request and a refused request no longer leaves the mark behind. Wrap the request that ends the session instead of calling `leave()` after it answers: `leaving(account.delete.run(input))`.

### Fixed

- `useSignOut` runs its request through the same `leaving` wrapper in the auth owner's registry, so a sign-out that succeeds and unmounts the signed-in screens keeps its mark and a refused one clears it without a remount check.
