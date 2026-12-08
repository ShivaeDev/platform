import { Effect } from "effect";
import type { ClientSendOptions, PgBossClient } from "#server/adapters/client.ts";
import { toPgBossError } from "#server/error.ts";

export function send(client: PgBossClient, name: string, data: object, options: ClientSendOptions | undefined) {
	return Effect.tryPromise({ catch: (error) => toPgBossError("enqueue", error, name), try: () => client.send(name, data, options) });
}
