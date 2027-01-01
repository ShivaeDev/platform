import type { Html } from "effect/ui/html";
import { QueryRate } from "#client/QueryRate.ts";
import { type RateLimit, tokenBucket } from "#client/tokenBucket.ts";
import type { PublicNote } from "#modules/chalk/shapes.ts";

interface Measured {
	readonly lastSaveDelayMs: number | null;
	readonly notes: readonly (typeof PublicNote.Type)[];
	readonly rateLimit: typeof RateLimit.Type;
	readonly sqlStatementCount: number;
	readonly wiperPaths: number;
}

// What the chalkboard costs the server at this moment: database queries, the time of a save, the chalk on the page, and the visitor's token rateLimit,
// which is their rate limit.
export function liveNumbers<M>(h: Html.H<M>, { lastSaveDelayMs, notes, rateLimit, sqlStatementCount, wiperPaths }: Measured) {
	const pointCount = notes.reduce((sum, { pieces }) => sum + (pieces ?? []).flat().length, 0);
	const numbers = [
		{ name: "queries since deploy", value: sqlStatementCount.toLocaleString("en") },
		{ name: "for a save", value: lastSaveDelayMs === null ? "–" : `${lastSaveDelayMs} ms` },
		{ name: "points of chalk", value: pointCount.toLocaleString("en") },
		{ name: "rubs of the wiper", value: wiperPaths.toLocaleString("en") },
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
