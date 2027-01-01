import type { Html } from "effect/ui/html";
import type { BoardData } from "#client/BoardData.ts";
import { QueryRate } from "#client/QueryRate.ts";
import { type RateLimit, tokenBucket } from "#client/tokenBucket.ts";

interface Measured {
	readonly boardData: BoardData;
	readonly lastSaveDelayMs: number | null;
	readonly notes: BoardData["notes"];
	readonly rateLimit: typeof RateLimit.Type;
}

// What the chalkboard costs the server at this moment: database queries, the time of a save, the chalk on the page, and the visitor's rate limit.
// `notes` are those of the board with the pieces that are still being drawn.
export function liveNumbers<M>(h: Html.H<M>, { boardData, lastSaveDelayMs, notes, rateLimit }: Measured) {
	const sqlStatementCount = Math.max(0, ...boardData.answerStats.map((answer) => answer.sqlStatementCount));
	const pointCount = notes.reduce((sum, { pieces }) => sum + (pieces ?? []).flat().length, 0);
	const numbers = [
		{ name: "queries since deploy", value: sqlStatementCount.toLocaleString("en") },
		{ name: "for a save", value: lastSaveDelayMs === null ? "–" : `${lastSaveDelayMs} ms` },
		{ name: "points of chalk", value: pointCount.toLocaleString("en") },
		{ name: "rubs of the wiper", value: boardData.wiperPaths.length.toLocaleString("en") },
	];
	return h.dl.class("live-numbers").children(
		tokenBucket(h, rateLimit),
		h.div
			.key("query-rate")
			.class("query-rate")
			.children(h.dt("queries a second"), QueryRate(h, { props: { sqlStatementCount } })),
		// The value is the key, so a changed number is a new element and plays its highlight animation.
		numbers.map(({ name, value }) => h.div.key(name).children(h.dt(name), h.dd.key(value).children(value))),
	);
}
