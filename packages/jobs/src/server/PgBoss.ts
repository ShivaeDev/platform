import { Context } from "effect";
import type { JobsConnection } from "#server/JobsConnection.ts";

export class PgBoss extends Context.Service<PgBoss, JobsConnection>()("@shivaedev/jobs/PgBoss") {}
