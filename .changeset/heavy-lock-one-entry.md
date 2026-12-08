---
"@shivaedev/heavy-lock": minor
---

### Breaking

- `@shivaedev/heavy-lock`: `acquireHeavyLock` and the `@shivaedev/heavy-lock/acquire.ts` module are gone; `withHeavyLock` is the one way to hold the lock from Effect. Migrate `Effect.scoped(Effect.flatMap(acquireHeavyLock(options), (held) => work(held.env)))` to `withHeavyLock(Effect.flatMap(HeldLock, (held) => work(held.env)), options)`.
- `@shivaedev/heavy-lock`: `HeavyLockOptions` and `HeavyLockServices` move from `@shivaedev/heavy-lock/acquire.ts` to `@shivaedev/heavy-lock/withHeavyLock.ts`. Migrate by importing them from `withHeavyLock.ts`.
