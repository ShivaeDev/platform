import { type Context, Effect, Exit, Scope } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { observeClientErrors } from "#server/clientErrors.ts";
import type { StopOptions } from "#server/clientOptions.ts";
import { toPgBossError } from "#server/error.ts";
import { jobStorePlans } from "#server/jobStorePlans.ts";
import type { AcquireClientOptions, ClientEngine } from "#server/lifecycle.ts";

interface StartingClient {
	readonly client: PgBossClient;
	readonly ready: Promise<void>;
	readonly stop: (options?: StopOptions) => Promise<void>;
}

function startClient(options: AcquireClientOptions, report: (error: Error) => void): StartingClient {
	const client = options.clientFactory(options.constructor);
	observeClientErrors(client, report);
	let closing = false;
	const ready = (async () => {
		await client.start();
		if (!closing && options.constructor.migrate !== false && client.getDb !== undefined) {
			for (const plan of jobStorePlans(options.constructor.schema ?? "pgboss")) {
				await client.getDb().executeSql(plan);
			}
		}
	})();
	return {
		client,
		ready,
		stop: (settings) => {
			closing = true;
			return client.stop(settings);
		},
	};
}

const acquire = Effect.fnUntraced(function* (options: AcquireClientOptions, report: (error: Error) => void, stop?: StopOptions) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	return yield* Effect.gen(function* () {
		const lease = yield* Effect.acquireRelease(
			Effect.try({ catch: (error) => toPgBossError("start", error), try: () => startClient(options, report) }),
			(started) =>
				Effect.tryPromise({ catch: (error) => toPgBossError("stop", error), try: () => started.stop(stop) }).pipe(Effect.catch(Effect.logError)),
		);
		yield* Effect.tryPromise({ catch: (error) => toPgBossError("start", error), try: () => lease.ready });
		return { client: lease.client };
	}).pipe(
		Effect.provideService(Scope.Scope, scope),
		Effect.onError((cause) => Scope.close(scope, Exit.failCause(cause))),
	);
});

export const clientEngine: Context.Service.Shape<typeof ClientEngine> = { acquire };
