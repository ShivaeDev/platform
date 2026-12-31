import type { PgBossClient } from "#server/adapters/client.ts";

export interface JobsConnection {
	readonly client: PgBossClient;
	readonly schema: string;
}
