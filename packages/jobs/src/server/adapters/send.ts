import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import { toPgBossError } from "#server/error.ts";

export function send(client: PgBossClient, name: string, data: object, options: EnqueueOptions | undefined) {
	return Effect.tryPromise({ catch: (error) => toPgBossError("enqueue", error, name), try: () => client.send(name, data, options) });
}
