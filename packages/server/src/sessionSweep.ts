import { Layer } from "effect";
import type { AuthSchemaDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { sweepExpiredSessions } from "@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { HostSchedules } from "@shivaedev/jobs/server/HostSchedules.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

const SweepExpiredSessions = defineSchedule({ cron: "0 0 * * *", label: "Expired sessions", name: "sweep-expired-auth-sessions" });
const SessionJobs = makePgBoss("@shivaedev/server/SessionJobs", [SweepExpiredSessions.name]);

export function sessionSweep(auth: AuthSchemaDeclaration) {
	return {
		listed: Layer.succeed(HostSchedules, [SweepExpiredSessions]),
		worker: SessionJobs.layer({ jobs: [SweepExpiredSessions.run(sweepExpiredSessions(auth))] }),
	};
}
