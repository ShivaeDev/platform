import { Effect } from "effect";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { eraseDeletedRows } from "@shivaedev/sql/eraseDeletedRows.ts";
import type { AppDescription } from "#AppDescription.ts";

const EraseDeletedRows = defineSchedule({ cron: "0 0 * * *", name: "erase-deleted-rows" });
const eraseRows = EraseDeletedRows.run(eraseDeletedRows());

// The jobs that the host runs for every app, beside those of the app's modules.
export const hostJobs = Effect.fnUntraced(function* ({ auth }: AppDescription) {
	if (auth === undefined) {
		return [eraseRows];
	}
	// Better Auth is optional, so only an app with a sign-in loads it.
	const { sessionJobs } = yield* Effect.promise(() => import("#sessionJobs.ts"));
	if (auth.roles === undefined) {
		return [eraseRows, ...sessionJobs(auth)];
	}
	const { errorMail } = yield* Effect.promise(() => import("#errorMail.ts"));
	return [errorMail({ ...auth, roles: auth.roles }), eraseRows, ...sessionJobs(auth)];
});

export type HostJob = Effect.Success<ReturnType<typeof hostJobs>>[number];
