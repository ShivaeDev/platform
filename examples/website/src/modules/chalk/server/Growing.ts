import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverNow } from "#modules/chalk/server/now.ts";
import { LineRows } from "#modules/chalk/server/repositories.ts";

const WAITS_FOR_EACH = 60;
const WAITS_AT_MOST = 600;

// The lines that somebody draws right now, and those that the janitor takes. A finished one stays for a moment, until its note brings the whole line.
export const Growing = query("growing", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const now = yield* DateTime.now;
		const rows = yield* (yield* LineRows).findMany({
			orderBy: { direction: "desc", field: "noteId" },
			where: { updatedAt: { gte: DateTime.subtract(now, { minutes: 1 }) } },
		});
		const justNow = DateTime.subtract(now, { seconds: 3 });
		const lines = rows.flatMap(({ done, ...line }) => {
			if (line.swept > 0) {
				return [{ ...line, strokes: done ? [] : line.strokes }];
			}
			return done && DateTime.isLessThan(line.updatedAt, justNow) ? [] : [line];
		});
		const answer = { lines, ...(yield* serverNow) };
		// Each piece that anybody draws wakes this query in every window. When many draw at once it rests, and their pieces go out together.
		const drawing = rows.filter(({ done, updatedAt }) => !done && DateTime.isGreaterThan(updatedAt, justNow)).length;
		yield* Effect.sleep(Math.min(WAITS_AT_MOST, Math.max(0, drawing - 2) * WAITS_FOR_EACH));
		return answer;
	},
});
