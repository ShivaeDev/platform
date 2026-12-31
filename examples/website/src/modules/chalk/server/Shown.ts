import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { seen } from "#modules/chalk/server/seen.ts";

const newestFirst = { direction: "desc", field: "id" } as const;

// The chalk on the page, and what went in the last seconds, so that every window can still play how it was wiped away.
export const Shown = query("shown", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const rows = yield* NoteRows;
		const justNow = DateTime.subtract(yield* DateTime.now, { seconds: 6 });
		const up = yield* rows.findMany({ limit: 80, orderBy: newestFirst, where: { stage: { in: ["waiting", "checking", "live"] } } });
		const gone = yield* rows.findMany({ limit: 20, orderBy: newestFirst, where: { endedAt: { gte: justNow } } });
		return yield* seen([...up, ...gone]);
	},
});
