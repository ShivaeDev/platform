import { Config, Effect, Redacted } from "effect";
import { isSensitiveKey, redactText } from "@shivaedev/errors/sensitive.ts";
import { toPgBossError } from "#server/error.ts";
import { isLostConnection } from "#server/isLostConnection.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import type { PgBossOptions } from "#server/service.ts";
import { STOP_TIMEOUT } from "#server/stopTimeout.ts";

// pg-boss hands its options on to pg's pool, although its types do not name these two.
const POOL = { idleTimeoutMillis: 60_000, maxLifetimeSeconds: 600 };

export const acquireClient = Effect.fnUntraced(function* ({ connectionString, max, schema }: PgBossOptions) {
	const url = Redacted.value(connectionString ?? (yield* Config.Redacted("DATABASE_URL")));
	const clientFactory = yield* JobsClientFactory;
	const run = Effect.runForkWith(yield* Effect.context<never>());
	const client = yield* Effect.acquireRelease(
		Effect.try({
			catch: (error) => toPgBossError("start", error),
			try: () =>
				clientFactory({
					...POOL,
					...(max === undefined ? {} : { max }),
					...(schema === undefined ? {} : { schema }),
					connectionString: url,
					migrate: false,
					useListenNotify: true,
				}),
		}),
		(started) =>
			Effect.tryPromise({ catch: (error) => toPgBossError("stop", error), try: () => started.stop({ timeout: STOP_TIMEOUT }) }).pipe(
				Effect.catch(Effect.logError),
			),
	);
	// Pool shutdown can resolve before its clients finish disconnecting, so the listener outlives the client's stop.
	client.on("error", (error) => {
		const reason = { event: "pg_boss_error", message: redactText(error.message, isSensitiveKey) };
		run(
			isLostConnection(error) ? Effect.logWarning("The jobs lost PostgreSQL and connect again", reason) : Effect.logError("The jobs failed", reason),
		);
	});
	yield* Effect.tryPromise({ catch: (error) => toPgBossError("start", error), try: () => client.start() });
	return { client, schema: schema ?? "pgboss" };
}, maskingLogs);
