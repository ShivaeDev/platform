import type { Html } from "effect/ui/html";

interface Here {
	readonly statements: number;
	readonly windows: number;
}

export function numbers<M>(h: Html.H<M>, { statements, windows }: Here, tookMs: number | null) {
	const all = [
		{ name: windows === 1 ? "window is open" : "windows are open", value: `${windows}` },
		{ name: "database queries since the last deploy", value: statements.toLocaleString("en") },
		{ name: "from your press to everybody’s page", value: tookMs === null ? "–" : `${tookMs} ms` },
	];
	// A new key for a new value, so that the number lights up when it changes.
	return h.dl
		.class("numbers")
		.children(all.map(({ name, value }, index) => h.div.key(`${index}`).children(h.dt(name), h.dd.key(value).children(value))));
}
