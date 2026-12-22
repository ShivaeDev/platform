import type { Context, Effect } from "effect";
import type { PgBossInspection } from "#server/inspection/service.ts";
import type { PgBossService } from "#server/service.ts";

export type JobRequest<A = unknown, E = unknown> = (
	jobs: PgBossService,
	inspection: Context.Service.Shape<typeof PgBossInspection>,
) => Effect.Effect<A, E>;
