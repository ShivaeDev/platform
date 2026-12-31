import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { LineRows } from "#modules/chalk/server/repositories.ts";

// The lines that somebody draws right now. A finished one stays for a moment, until its note brings the whole line.
export const Growing = query("growing", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const lately = DateTime.subtract(yield* DateTime.now, { seconds: 20 });
		const lines = yield* (yield* LineRows).findMany({
			limit: 40,
			orderBy: { direction: "desc", field: "noteId" },
			where: { updatedAt: { gte: lately } },
		});
		return { lines, ...(yield* serverNow) };
	},
});
