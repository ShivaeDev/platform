import { Effect } from "effect";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import type { AppJob } from "#AppJob.ts";

export const describedJobs = Effect.fnUntraced(function* (app: AppDescription, modules: DescribedModules | undefined) {
	if (app.jobs === undefined) {
		return [];
	}
	// pg-boss is optional, so only an app with jobs loads it.
	const { hostJobs } = yield* Effect.promise(() => import("#hostJobs.ts"));
	const jobs: readonly AppJob[] = [...(modules?.jobs ?? []), ...(yield* hostJobs(app))];
	return jobs;
});
