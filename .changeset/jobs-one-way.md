---
"@shivaedev/jobs": minor
---

### Breaking

- `EnqueueOptions` from `server/enqueueOptions.ts` no longer has `db`, so neither does `ScheduleOptions`. `enqueue` already joins the active SQL transaction: delete the option and enqueue inside `transact` to commit the job with the application's writes.
- `PgBossOptions` from `server/service.ts` no longer has `clientCacheKey`, and `pgBossLayer` no longer fails with `PgBossClientOptionsError`. Provide one `pgBossLayer` to every jobs Layer of the application's Layer graph; native Layer memoization gives them one client. Delete the key.
- `PgBossClientOptionsError` is removed from `server/error.ts`. Delete code that catches it.
- `installPgBossSchema` is removed from `server/schema.ts`. Put `pgBossSchema({ schema })` in the `components` of the application's migrations, or of `makePostgresTestLayer`'s migrations for test templates.
- `Jobs.layer` no longer accepts `onError`: pg-boss client errors are logged as `{ event: "pg_boss_error", message }` with secrets redacted. Delete the option and read the log instead. `PgBossLayerOptions` and `PgBossDefinition["layer"]` from `server/service.ts` drop their error-handler requirements type parameter; write `PgBossLayerOptions<Registrations>`.
- `jobModule` from `server/jobModule.ts` drops its third type parameter, the error-handler requirements. Calls that infer it need no edit.
- `AcquireClientOptions` from `server/lifecycle.ts` no longer has `clientCacheKey`, `AcquiredClient` no longer has `cacheKey` or `reused`, and `ClientEngine.acquire` no longer fails with `PgBossClientOptionsError`. The `PgBoss` service from `server/PgBoss.ts` carries `client`, `schema` and `stop`; drop `reused` where you provide it.
- `server/adapters/lifecycle.ts` is renamed `server/adapters/clientEngine.ts`, and it no longer exports `StartingClient`. Import `clientEngine` from the new path.
- `server/adapters/clientErrors.ts` moves to `server/clientErrors.ts`, and `subscribeClientErrors` is removed: `observeClientErrors` sends every client error to its one listener.
- `server/adapters/clientCache.ts`, `server/adapters/clientErrorReporter.ts` and `server/clientErrorSubscription.ts` are removed with the client cache and `onError`.
- `registerJobs` from `server/adapters/register.ts` and `registerReleasedJobs` from `server/adapters/registerReleasedJobs.ts` drop their `replaceWorkers` argument, and `pgBossDefinitionLayer` from `server/adapters/pgBossDefinitionLayer.ts` drops its error-handler requirements type parameter.
- `PgBossClient["send"]` from `server/adapters/client.ts` takes the new `ClientSendOptions`, `EnqueueOptions` plus the per-call `db`, which `ClientUpdateOptions` now extends; `transactionDb` from `server/adapters/transactionDb.ts` is typed `ClientDatabase | undefined`.
