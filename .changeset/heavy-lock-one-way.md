---
"@shivaedev/heavy-lock": minor
---

### Breaking

- `@shivaedev/heavy-lock`: `heavyLockLayer` is gone. Migrate by wrapping the work in `withHeavyLock(effect, { command })`, or by calling `acquireHeavyLock` inside the Scope that should own the hold.
- `@shivaedev/heavy-lock`: `HeavyLockOptions` keeps only `command`; `lockPath`, `pollInterval` and `hungAfter` are gone. Migrate by setting `HEAVY_PROCESS_LOCK` (through the environment or a `ConfigProvider`) instead of `lockPath`. A waiter polls every second and warns after a fifteen-minute hold.
