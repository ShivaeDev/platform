import { Context } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";

export class PgBoss extends Context.Service<PgBoss, { readonly client: PgBossClient; readonly schema: string }>()("@shivaedev/jobs/PgBoss") {}
