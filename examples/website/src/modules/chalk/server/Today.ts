import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { NoteRows, RubRows } from "#modules/chalk/server/repositories.ts";
import { rubbed } from "#modules/chalk/server/rubbed.ts";
import { seen } from "#modules/chalk/server/seen.ts";

// The last day for the replay. What a visitor wiped away stays away, because that is how somebody removes what should not be read.
export const Today = query("today", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const yesterday = DateTime.subtract(yield* DateTime.now, { days: 1 });
		const rows = yield* (yield* NoteRows).findMany({
			limit: 60,
			orderBy: { direction: "desc", field: "id" },
			where: { createdAt: { gte: yesterday }, stage: { in: ["live", "swept"] }, userId: anyone },
		});
		const rubs = yield* (yield* RubRows).findMany({
			limit: 2000,
			orderBy: { direction: "desc", field: "id" },
			where: { rubbedAt: { gte: yesterday } },
		});
		return { notes: (yield* seen(rows)).toReversed(), rubs: yield* rubbed(rubs) };
	},
});
