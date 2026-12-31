import type { Html } from "effect/ui/html";
import { namedRows } from "#namedRows.ts";
import { edgeOf, NARROWEST, widthOf } from "#nameRoom.ts";
import { percent } from "#percent.ts";

// The narrowest chart that each set of names is for, in rem, so that a larger text setting gets fewer. `chart.css` picks the set.
const ROOMS = [
	["narrow", NARROWEST],
	["small", 24],
	["medium", 30],
	["wide", 48],
] as const;

interface Names {
	readonly beside: readonly string[];
	readonly end: "first" | "last";
	// Rows that share a name, such as the runs of a day, are named once. Every bar keeps its own.
	readonly once?: boolean;
}

export function axisNames<M>(h: Html.H<M>, names: readonly string[], stops: readonly number[], { beside, end, once = false }: Names) {
	const sets = ROOMS.map(([name, room]) => {
		const taken = Math.min(Math.max(0, ...beside.map((words) => widthOf(words, room * 2))), room * 0.4);
		const rows = namedRows({ end, names, plot: room - taken - 0.625, room, stops });
		return { name, rows: new Set(rows.filter((row, place) => !once || place === 0 || names[row] !== names[rows[place - 1] ?? -1])) };
	});
	return stops.flatMap((at, row) => {
		const rooms = sets.flatMap(({ name, rows }) => (rows.has(row) ? [name] : []));
		if (rooms.length === 0) {
			return [];
		}
		const edge = edgeOf(names, stops, row);
		return h.span
			.key(`${row}`)
			.attrs({ "data-place": edge, "data-room": rooms.join(" ") })
			.style({ left: { end: "100%", middle: percent(at), start: "0%" }[edge] })
			.children(names[row]);
	});
}
