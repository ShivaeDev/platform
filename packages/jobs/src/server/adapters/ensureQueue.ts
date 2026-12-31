import { Effect } from "effect";
import type { ClientQueueOptions, PgBossClient, StoredQueue } from "#server/adapters/client.ts";
import { PgBossQueueOptionsError } from "#server/error.ts";
import { deadLetterQueueName } from "#server/health.ts";

function attempt<A>(call: () => Promise<A>) {
	return Effect.tryPromise({ catch: (error) => error, try: call });
}

export const ensureQueue = Effect.fnUntraced(function* (
	client: PgBossClient,
	stored: ReadonlyMap<string, StoredQueue>,
	name: string,
	options: Omit<ClientQueueOptions, "deadLetter" | "notify">,
) {
	const deadLetter = deadLetterQueueName(name);
	const desired = { heartbeatSeconds: 60, retryBackoff: true, retryLimit: 9, ...options, deadLetter, notify: true };
	if (!stored.has(deadLetter)) {
		yield* attempt(() => client.createQueue(deadLetter));
	}
	const existing = stored.get(name);
	if (existing === undefined) {
		return yield* attempt(() => client.createQueue(name, desired));
	}
	const { policy, ...mutable } = desired;
	if (policy !== undefined && policy !== existing.policy) {
		return yield* new PgBossQueueOptionsError({ options: ["policy"], queue: name });
	}
	const changed = Object.entries(mutable).some(([key, value]) => value !== undefined && value !== Reflect.get(existing, key));
	if (!changed) {
		return;
	}
	// pg-boss validates retryDelayMax against retryBackoff in the same update.
	yield* attempt(() => client.updateQueue(name, mutable));
});
