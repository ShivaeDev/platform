import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverFigures } from "#modules/chalk/server/figures.ts";
import { LineRepository } from "#modules/chalk/server/repositories.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

const FINISHED_LINE_STAYS_SECONDS = 3;

// The lines that visitors are drawing and those that the janitor is removing piece by piece. A finished line is also a note, which the query
// "notes" sends whole. It stays here until that note has arrived, and while the janitor removes it only to say how many pieces are gone.
export const LinesBeingDrawn = query("linesBeingDrawn", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		yield* waitInCrowd;
		const now = yield* DateTime.now;
		const changedLines = yield* (yield* LineRepository).findMany({
			orderBy: { direction: "desc", field: "noteId" },
			where: { updatedAt: { gte: DateTime.subtract(now, { minutes: 1 }) } },
		});
		const recently = DateTime.subtract(now, { seconds: FINISHED_LINE_STAYS_SECONDS });
		const lines = changedLines
			.filter(({ done, sweptPieces, updatedAt }) => !done || sweptPieces > 0 || DateTime.isGreaterThanOrEqualTo(updatedAt, recently))
			.map(({ done, ...line }) => ({ ...line, pieces: done && line.sweptPieces > 0 ? [] : line.pieces }));
		return { lines, ...(yield* serverFigures) };
	},
});
