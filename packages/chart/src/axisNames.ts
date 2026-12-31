import type { Html } from "effect/ui/html";
import { percent } from "#percent.ts";

const NAMED = 6;

// As many rows as fit get a name, spread evenly, the first and the last among them.
function namedRows(stops: readonly number[]) {
	const every = stops.map((_, index) => index);
	if (stops.length <= NAMED) {
		return every;
	}
	const [first, last] = [stops[0] ?? 0, stops.at(-1) ?? 1];
	const spread = Array.from({ length: NAMED }, (_, index) => {
		const wanted = first + (index / (NAMED - 1)) * (last - first);
		return every.reduce((best, each) => (Math.abs((stops[each] ?? 0) - wanted) < Math.abs((stops[best] ?? 0) - wanted) ? each : best), 0);
	});
	return [...new Set(spread)];
}

function placeOf(share: number) {
	if (share < 0.05) {
		return "start";
	}
	return share > 0.95 ? "end" : "middle";
}

export function axisNames<M>(h: Html.H<M>, names: readonly string[], stops: readonly number[], sideways: boolean) {
	if (sideways) {
		return names.map((name, index) => h.span.key(`${index}`).children(name));
	}
	return namedRows(stops).map((index) => {
		const at = stops[index] ?? 0;
		const name = h.span
			.key(`${index}`)
			.attr("data-place", placeOf(at))
			.style({ left: percent(at) });
		return name.children(names[index]);
	});
}
