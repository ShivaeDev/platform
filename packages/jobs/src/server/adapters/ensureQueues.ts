import { Effect } from "effect";
import type { QueueResult } from "pg-boss";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import type { JobRegistration } from "#server/definition.ts";
import { PgBossQueueOptionsError, toPgBossError } from "#server/error.ts";
import { deadLetterQueueName } from "#server/health.ts";

const ensureQueue = Effect.fnUntraced(function* ({ name, queueOptions }: JobRegistration["queue"], stored: ReadonlyMap<string, QueueResult>) {
	const deadLetter = deadLetterQueueName(name);
	const desired = { heartbeatSeconds: 60, retryBackoff: true, retryLimit: 9, ...queueOptions, deadLetter, notify: true };
	if (!stored.has(deadLetter)) {
		yield* callPgBoss("register", name, (client) => client.createQueue(deadLetter));
	}
	const existing = stored.get(name);
	if (existing === undefined) {
		return yield* callPgBoss("register", name, (client) => client.createQueue(name, desired));
	}
	const { policy, ...mutable } = desired;
	if (policy !== undefined && policy !== existing.policy) {
		return yield* new PgBossQueueOptionsError({ options: ["policy"], queue: name });
	}
	if (Object.entries(mutable).some(([key, value]) => value !== undefined && value !== Reflect.get(existing, key))) {
		// pg-boss validates retryDelayMax against retryBackoff in the same update.
		yield* callPgBoss("register", name, (client) => client.updateQueue(name, mutable));
	}
});

export const ensureQueues = Effect.fnUntraced(function* (jobs: readonly JobRegistration[]) {
	if (new Set(jobs.map(({ queue }) => queue.name)).size !== jobs.length) {
		return yield* toPgBossError("register", new TypeError("pg-boss job names must be unique"));
	}
	if (jobs.length === 0) {
		return;
	}
	// Nearly every start finds its queues as the last one left them, so one read answers for all of them.
	const names = jobs.flatMap(({ queue }) => [queue.name, deadLetterQueueName(queue.name)]);
	const queues = yield* callPgBoss("register", undefined, (client) => client.getQueues(names));
	const stored = new Map(queues.map((queue) => [queue.name, queue]));
	for (const { queue } of jobs) {
		yield* ensureQueue(queue, stored);
	}
});
