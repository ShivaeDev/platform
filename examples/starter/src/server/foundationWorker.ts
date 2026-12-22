import { sweepExpiredSessions } from "@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { jobModule } from "@shivaedev/jobs/server/jobModule.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

const SweepExpiredSessions = defineSchedule({
	cron: "0 0 * * *",
	label: "Expired sessions",
	name: "sweep-expired-auth-sessions",
	schedule: { tz: "UTC" },
});

const FoundationJobs = makePgBoss("app/FoundationJobs", [SweepExpiredSessions.name]);

export const foundationWorker = jobModule(FoundationJobs.layer, {
	jobs: [SweepExpiredSessions.run(sweepExpiredSessions)],
});
