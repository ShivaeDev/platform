import { Effect } from "effect";
import { eraseOldGuests } from "@shivaedev/identity/server/better-auth/eraseOldGuests.ts";
import { mountedAccountDeletion } from "@shivaedev/identity/server/better-auth/mountedAccountDeletion.ts";
import { sweepExpiredSessions } from "@shivaedev/identity/server/better-auth/sweepExpiredSessions.ts";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import type { DescribedAuth } from "#AppDescription.ts";

const SweepExpiredSessions = defineSchedule({ cron: "0 0 * * *", name: "sweep-expired-auth-sessions" });
const EraseOldGuests = defineSchedule({ cron: "0 * * * *", name: "erase-old-guests" });

export function sessionJobs(auth: DescribedAuth) {
	const sweep = SweepExpiredSessions.run(sweepExpiredSessions(auth));
	const erase = EraseOldGuests.run(eraseOldGuests(auth).pipe(Effect.provide(mountedAccountDeletion(auth))));
	return auth.guests === undefined ? [sweep] : [sweep, erase];
}
