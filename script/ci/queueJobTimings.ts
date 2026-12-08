import { Effect, Schema } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { finalJobTiming, JobTiming } from "#ci/jobTiming.ts";

export const QueueJobs = Schema.Struct({ jobs: Schema.Array(JobTiming) });

export const queueJobTimings = Effect.fn("CI.queueJobTimings")(function* (repository: string, runId: string) {
	const github = yield* GitHub;
	for (let attempt = 0; ; attempt += 1) {
		const response = yield* github
			.read(`/repos/${repository}/actions/runs/${runId}/jobs?filter=latest&per_page=100`)
			.pipe(Effect.flatMap((jobs) => jobs.decode(QueueJobs)));
		const matched = response.jobs.filter((job) => /^(?:build|tests \(\d+\)|packed consumers \(\d+\))$/u.test(job.name));
		if (matched.length > 0 && matched.every(finalJobTiming)) {
			return response;
		}
		if (attempt === 4) {
			return response;
		}
		yield* Effect.sleep("5 seconds");
	}
});
