import { Config, Effect, Redacted } from "effect";
import { clientErrorLogger } from "#server/adapters/clientErrorLogger.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { ClientEngine } from "#server/lifecycle.ts";
import type { PgBossOptions } from "#server/service.ts";

export const acquireClient = Effect.fnUntraced(function* (options: PgBossOptions) {
	const { connectionString, stop, ...settings } = options;
	const constructorOptions = {
		...settings,
		connectionString: Redacted.value(connectionString ?? (yield* Config.Redacted("DATABASE_URL"))),
		idleTimeoutMillis: 60_000,
		maxLifetimeSeconds: 600,
		useListenNotify: true,
	} as const;
	const report = yield* clientErrorLogger();
	const engine = yield* ClientEngine;
	const clientFactory = yield* JobsClientFactory;
	const acquired = yield* engine.acquire({ clientFactory, constructor: constructorOptions }, report, stop);
	return { ...acquired, schema: settings.schema ?? "pgboss", stop };
});
