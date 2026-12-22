import { Effect } from "effect";
import { toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const retry = Effect.fn("PgBossOperations.retry")(function* ({ name }: { readonly name: string }, id: string) {
	const { client } = yield* PgBoss;
	yield* Effect.tryPromise({
		catch: (error) => toPgBossError("retry", error, name),
		try: async () => {
			const [job] = await client.findJobs(name, { id });
			if (job?.state !== "failed" && job?.state !== "retry") {
				return;
			}
			if (job.state === "failed") {
				await client.retry(name, id);
			}
			await client.update(name, undefined, { id, startAfter: 0 });
		},
	});
});
