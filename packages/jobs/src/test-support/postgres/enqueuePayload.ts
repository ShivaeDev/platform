import type { Schema } from "effect";
import type { QueueDefinition } from "#server/definition.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import type { PgBossService } from "#server/service.ts";
import type { StoryPayload } from "#test/postgres/databaseEngine.ts";

export function enqueuePayload<TPayload extends StoryPayload>(
	jobs: PgBossService,
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	options: Omit<EnqueueOptions, "id">,
) {
	const { singletonKey: _key, ...keyed } = options;
	if (queue.id === undefined) {
		return queue.key === undefined
			? jobs.enqueue({ ...queue, id: undefined, key: undefined }, payload, options)
			: jobs.enqueue({ ...queue, id: undefined }, payload, keyed);
	}
	return queue.key === undefined ? jobs.enqueue({ ...queue, key: undefined }, payload, options) : jobs.enqueue(queue, payload, keyed);
}
