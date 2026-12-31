import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { seen } from "#modules/chalk/server/seen.ts";

// The last day for the replay. What a visitor wiped away stays away, because that is how somebody removes what should not be read.
export const Today = query("today", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const yesterday = DateTime.subtract(yield* DateTime.now, { days: 1 });
		const rows = yield* (yield* NoteRows).findMany({
			limit: 60,
			orderBy: { direction: "desc", field: "id" },
			where: { createdAt: { gte: yesterday }, stage: { in: ["live", "swept"] } },
		});
		return (yield* seen(rows)).toReversed();
	},
});
