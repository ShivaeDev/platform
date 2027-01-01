import { DateTime, Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { answerStamp } from "#modules/chalk/server/answerStamp.ts";
import { LineRepository } from "#modules/chalk/server/repositories.ts";

const FINISHED_LINE_STAYS_SECONDS = 3;
const LINES_WITHOUT_DELAY = 2;
const DELAY_PER_LINE_MS = 60;
const MAX_DELAY_MS = 600;

// Every new piece of a line makes this query run again for everybody who has the page open. While many people draw, each answer waits a little,
// so that the pieces saved in the meantime go out together.
function delayAnswer(unfinishedLines: number) {
	return Effect.sleep(Math.min(MAX_DELAY_MS, Math.max(0, unfinishedLines - LINES_WITHOUT_DELAY) * DELAY_PER_LINE_MS));
}

// The lines that visitors are drawing and those that the janitor is removing piece by piece. A finished line is also a note, which the query
// "notes" sends whole. It stays here until that note has arrived, and while the janitor removes it only to say how many pieces are gone.
export const LinesBeingDrawn = query("linesBeingDrawn", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const now = yield* DateTime.now;
		const changedLines = yield* (yield* LineRepository).findMany({
			orderBy: { direction: "desc", field: "noteId" },
			where: { updatedAt: { gte: DateTime.subtract(now, { minutes: 1 }) } },
		});
		const recently = DateTime.subtract(now, { seconds: FINISHED_LINE_STAYS_SECONDS });
		const lines = changedLines
			.filter(({ done, sweptPieces, updatedAt }) => !done || sweptPieces > 0 || DateTime.isGreaterThanOrEqualTo(updatedAt, recently))
			.map(({ done, ...line }) => ({ ...line, pieces: done && line.sweptPieces > 0 ? [] : line.pieces }));
		const answer = { lines, ...(yield* answerStamp) };
		yield* delayAnswer(changedLines.filter(({ done, updatedAt }) => !done && DateTime.isGreaterThan(updatedAt, recently)).length);
		return answer;
	},
});
