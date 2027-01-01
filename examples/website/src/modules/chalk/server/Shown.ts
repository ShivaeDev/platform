import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import { seen } from "#modules/chalk/server/seen.ts";

// The chalk of some blocks, and what went in the last seconds, so that every window can still play how it was wiped away.
export const Shown = query("shown", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		const justNow = DateTime.subtract(yield* DateTime.now, { seconds: 6 });
		const rows = yield* (yield* NoteRows).findMany({ orderBy: { direction: "desc", field: "id" }, where: { block: { in: blocks }, userId: anyone } });
		const notes = yield* seen(rows.filter(({ endedAt }) => endedAt === null || DateTime.isGreaterThanOrEqualTo(endedAt, justNow)));
		return { notes, ...(yield* serverNow) };
	},
});
