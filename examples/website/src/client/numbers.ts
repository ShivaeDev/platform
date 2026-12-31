import type { Html } from "effect/ui/html";
import { type Bucket, bucket } from "#client/bucket.ts";
import { QueryRate } from "#client/QueryRate.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

export interface Counted {
	readonly notes: readonly (typeof Chalk.Type)[];
	readonly own: typeof Bucket.Type | undefined;
	readonly rubs: number;
	readonly statements: number;
	readonly tookMs: number | null;
}

export function numbers<M>(h: Html.H<M>, { notes, own, rubs, statements, tookMs }: Counted) {
	const points = notes.reduce((sum, { strokes }) => sum + (strokes ?? []).flat().length, 0);
	const all = [
		{ name: "queries since deploy", value: statements.toLocaleString("en") },
		{ name: "for a save", value: tookMs === null ? "–" : `${tookMs} ms` },
		{ name: "points of chalk", value: points.toLocaleString("en") },
		{ name: "rubs of the wiper", value: rubs.toLocaleString("en") },
	];
	// A new key for a new value, so that the number lights up when it changes.
	return h.dl.class("numbers").children(
		own !== undefined && bucket(h, own),
		h.div
			.key("rate")
			.class("queries")
			.children(h.dt("queries a second"), QueryRate(h, { props: { statements } })),
		all.map(({ name, value }, index) => h.div.key(`${index}`).class("count").children(h.dt(name), h.dd.key(value).children(value))),
	);
}
