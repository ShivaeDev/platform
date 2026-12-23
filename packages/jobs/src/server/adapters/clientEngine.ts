import { type Context, Effect, Exit, Scope } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { observeClientErrors } from "#server/clientErrors.ts";
import { toPgBossError } from "#server/error.ts";
import type { AcquireClientOptions, ClientEngine } from "#server/lifecycle.ts";
import { STOP_TIMEOUT } from "#server/stopTimeout.ts";

interface StartingClient {
	readonly client: PgBossClient;
	readonly ready: Promise<unknown>;
}

function startClient(options: AcquireClientOptions, report: (error: Error) => void): StartingClient {
	const client = options.clientFactory(options.constructor);
	observeClientErrors(client, report);
	return { client, ready: client.start() };
}

const acquire = Effect.fnUntraced(function* (options: AcquireClientOptions, report: (error: Error) => void) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	return yield* Effect.gen(function* () {
		const lease = yield* Effect.acquireRelease(
			Effect.try({ catch: (error) => toPgBossError("start", error), try: () => startClient(options, report) }),
			(started) =>
				Effect.tryPromise({ catch: (error) => toPgBossError("stop", error), try: () => started.client.stop({ timeout: STOP_TIMEOUT }) }).pipe(
					Effect.catch(Effect.logError),
				),
		);
		yield* Effect.tryPromise({ catch: (error) => toPgBossError("start", error), try: () => lease.ready });
		return { client: lease.client };
	}).pipe(
		Effect.provideService(Scope.Scope, scope),
		Effect.onError((cause) => Scope.close(scope, Exit.failCause(cause))),
	);
});

export const clientEngine: Context.Service.Shape<typeof ClientEngine> = { acquire };
