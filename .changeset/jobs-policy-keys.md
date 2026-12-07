---
"@shivaedev/jobs": minor
---

### Added

- `defineQueue` accepts `key` for the `short`, `stately`, `exclusive` and `key_strict_fifo` policies, so `enqueue` derives pg-boss's `singletonKey` from payload fields for every policy that scopes jobs by it. A `short`, `stately` or `exclusive` queue without a key still accepts a `singletonKey` send option.
- `id` and `key` parts accept `DateTime.Utc` and `DateTime.Zoned` fields. Each contributes its instant in ISO 8601 UTC, so equal instants give the same job id and singleton key whatever their zone.

### Breaking

- A `key_strict_fifo` queue must declare `key`, because pg-boss rejects its jobs without a `singletonKey`. Migrate by moving the field you passed as `singletonKey` in send options into the definition, such as `key: ["accountId"]`, and dropping the send option. A `key` part encodes its value as `[["accountId","string","…"]]`, so jobs already waiting under a hand-written key do not share it with new ones.
- `DefineScheduleOptions` moved from `@shivaedev/jobs/server/definition.ts` to `@shivaedev/jobs/server/defineSchedule.ts`, beside `defineSchedule`. Import the type from its new module.
