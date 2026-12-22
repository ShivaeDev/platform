import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { InspectionEngine } from "#server/InspectionEngine.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { busy } from "#server/services/inspection/busy.ts";
import { changes } from "#server/services/inspection/changes.ts";
import { counts } from "#server/services/inspection/counts.ts";
import { deferred } from "#server/services/inspection/deferred.ts";
import { health } from "#server/services/inspection/health.ts";
import { schedules } from "#server/services/inspection/schedules.ts";
import { storedJobs } from "#server/services/inspection/storedJobs.ts";
export const PgBossInspectionReads = defineService({
	id: "@shivaedev/jobs/PgBossInspectionReads",
	initialize: Effect.void,
	methods: () => ({ busy, changes, counts, deferred, health, schedules, storedJobs }),
	requires: [PgBoss, InspectionEngine],
});
