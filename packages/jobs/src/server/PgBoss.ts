import { Context } from "effect";
import type { AcquiredClient } from "#server/lifecycle.ts";

export class PgBoss extends Context.Service<PgBoss, AcquiredClient & { readonly schema: string }>()("@shivaedev/jobs/PgBoss") {}
