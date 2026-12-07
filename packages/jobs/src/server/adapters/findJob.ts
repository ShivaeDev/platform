import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";

export function findJob(client: PgBossClient, name: string, id: string) {
	const findJobs = client.findJobs?.bind(client);
	if (findJobs === undefined) {
		return Effect.fail(new TypeError("This pg-boss client does not support reading interrupted claims"));
	}
	return Effect.tryPromise({ catch: (error) => error, try: () => findJobs(name, { id }) });
}
