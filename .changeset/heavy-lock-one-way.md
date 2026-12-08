---
"@shivaedev/heavy-lock": minor
---

### Breaking

- `@shivaedev/heavy-lock`: `heavyLockLayer` is gone. Migrate by wrapping the work in `withHeavyLock(effect, { command })`.
- `@shivaedev/heavy-lock`: `HeavyLockOptions` keeps only `command`; `lockPath`, `pollInterval` and `hungAfter` are gone. Migrate by setting `HEAVY_PROCESS_LOCK` (through the environment or a `ConfigProvider`) instead of `lockPath`. A waiter polls every second and warns after a fifteen-minute hold.
- `@shivaedev/heavy-lock`: `acquireHeavyLock` and the `@shivaedev/heavy-lock/acquire.ts` module are gone; `withHeavyLock` is the one way to hold the lock from Effect. Migrate `Effect.scoped(Effect.flatMap(acquireHeavyLock(options), (held) => work(held.env)))` to `withHeavyLock(Effect.flatMap(HeldLock, (held) => work(held.env)), options)`, and import `HeavyLockOptions` and `HeavyLockServices` from `@shivaedev/heavy-lock/withHeavyLock.ts`.
