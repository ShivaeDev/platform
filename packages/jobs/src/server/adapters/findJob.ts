import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";

export function findJob(client: PgBossClient, name: string, id: string) {
	return Effect.tryPromise({ catch: (error) => error, try: () => client.findJobs(name, { id }) });
}
