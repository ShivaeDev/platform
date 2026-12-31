import { Effect } from "effect";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";

export const retry = Effect.fn("PgBossOperations.retry")(function* ({ name }: { readonly name: string }, id: string) {
	yield* callPgBoss("retry", name, async (client) => {
		const [job] = await client.findJobs(name, { id });
		if (job?.state !== "failed" && job?.state !== "retry") {
			return;
		}
		if (job.state === "failed") {
			await client.retry(name, id);
		}
		await client.update(name, undefined, { id, startAfter: 0 });
	});
});
