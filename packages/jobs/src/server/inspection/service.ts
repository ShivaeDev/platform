import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { activeJobs } from "#server/inspection/activeJobs.ts";
import { busy } from "#server/inspection/busy.ts";
import { changes } from "#server/inspection/changes.ts";
import { counts } from "#server/inspection/counts.ts";
import { deadLetteredJobs } from "#server/inspection/deadLetteredJobs.ts";
import { deferred } from "#server/inspection/deferred.ts";
import { failedJobs } from "#server/inspection/failedJobs.ts";
import { getJob } from "#server/inspection/getJob.ts";
import { health } from "#server/inspection/health.ts";
import { schedules } from "#server/inspection/schedules.ts";
import { storedJobs } from "#server/inspection/storedJobs.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const PgBossInspection = defineService({
	id: "@shivaedev/jobs/PgBossInspection",
	initialize: Effect.void,
	methods: () => ({ activeJobs, busy, changes, counts, deadLetteredJobs, deferred, failedJobs, getJob, health, schedules, storedJobs }),
	requires: [PgBoss],
});
