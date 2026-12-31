import type { Html } from "effect/ui/html";
import { type Bucket, bucket } from "#client/bucket.ts";

export interface Counted {
	readonly own: typeof Bucket.Type | undefined;
	readonly statements: number;
	readonly tookMs: number | null;
	readonly windows: number;
}

export function numbers<M>(h: Html.H<M>, { own, statements, tookMs, windows }: Counted) {
	const all = [
		{ name: windows === 1 ? "window is open" : "windows are open", value: `${windows}` },
		{ name: "database queries since the last deploy", value: statements.toLocaleString("en") },
		{ name: "in the server, from a save coming in to telling every window", value: tookMs === null ? "–" : `${tookMs} ms` },
	];
	// A new key for a new value, so that the number lights up when it changes.
	return h.dl.class("numbers").children(
		own !== undefined && bucket(h, own),
		all.map(({ name, value }, index) => h.div.key(`${index}`).children(h.dt(name), h.dd.key(value).children(value))),
	);
}
