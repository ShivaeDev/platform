import { defineService } from "@shivaedev/service/defineService.ts";
import { activeJobs } from "#server/inspection/activeJobs.ts";
import { counts } from "#server/inspection/counts.ts";
import { deadLetteredJobs } from "#server/inspection/deadLetteredJobs.ts";
import { failedJobs } from "#server/inspection/failedJobs.ts";
import { getJob } from "#server/inspection/getJob.ts";
import { health } from "#server/inspection/health.ts";
import { schedules } from "#server/inspection/schedules.ts";
import { storedJobs } from "#server/inspection/storedJobs.ts";
import { unfinishedJobs } from "#server/inspection/unfinishedJobs.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const PgBossInspection = defineService({
	id: "@shivaedev/jobs/PgBossInspection",
	methods: () => ({ activeJobs, counts, deadLetteredJobs, failedJobs, getJob, health, schedules, storedJobs, unfinishedJobs }),
	requires: [PgBoss],
});
