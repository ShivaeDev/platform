---
"@shivaedev/server": minor
---

### Breaking

- `appHost` no longer takes `config.disablePreemptiveShutdown`, which no app used. Its option types are `HostOptions`, in place of `AppHttpHostOptions` and `HostCoreOptions`.
- `appDatabase` on its own fails with Effect's `ConfigError` when `DATABASE_URL` is wrong. Inside a host the start still stops with `WrongSetting`.
- The type `ModuleLayer` is in `@shivaedev/server/ModuleLayer.ts`, no longer in `AppModule.ts`.
