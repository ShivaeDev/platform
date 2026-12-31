import { type Config, Layer, type Redacted } from "effect";
import { acquireClient } from "#server/adapters/acquireClient.ts";
import type { PgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export interface PgBossOptions {
	readonly connectionString?: Redacted.Redacted<string> | undefined;
	readonly max?: number | undefined;
	readonly schema?: string;
}

export function pgBossLayer(options: PgBossOptions = {}): Layer.Layer<PgBoss, PgBossError | Config.ConfigError> {
	return Layer.effect(PgBoss, acquireClient(options));
}
