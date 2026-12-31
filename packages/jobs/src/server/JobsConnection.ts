import type { PgBoss } from "pg-boss";

export interface JobsConnection {
	readonly client: PgBoss;
	readonly schema: string;
}
