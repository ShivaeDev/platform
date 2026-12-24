import { Effect } from "effect";
import type { AuthSchemaDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { eraseOldGuests } from "@shivaedev/identity/server/better-auth/eraseOldGuests.ts";
import { mountedAccountDeletion } from "@shivaedev/identity/server/better-auth/mountedAccountDeletion.ts";
import { sweepExpiredSessions } from "@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import type { DescribedAuth } from "#AppDescription.ts";

const SweepExpiredSessions = defineSchedule({ cron: "0 0 * * *", name: "sweep-expired-auth-sessions" });
const EraseOldGuests = defineSchedule({ cron: "0 * * * *", name: "erase-old-guests" });
const SessionJobs = makePgBoss("@shivaedev/server/SessionJobs");

export function sessionQueues({ guests }: AuthSchemaDeclaration) {
	return guests === undefined ? [SweepExpiredSessions] : [SweepExpiredSessions, EraseOldGuests];
}

export function sessionSweep(auth: DescribedAuth) {
	const sweep = SweepExpiredSessions.run(sweepExpiredSessions(auth));
	const erase = EraseOldGuests.run(eraseOldGuests(auth).pipe(Effect.provide(mountedAccountDeletion(auth))));
	return SessionJobs.layer({ jobs: auth.guests === undefined ? [sweep] : [sweep, erase] });
}
