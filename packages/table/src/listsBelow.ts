import { View } from "effect/ui";
import type { Content } from "#Look.ts";
import type { ReadColumn } from "#ReadColumn.ts";
import type { Line } from "#readRows.ts";
import { widthOf } from "#widthOf.ts";

// In rem, for text of 0.875rem.
const LETTER = 0.5;
const PADDING = 1;
const FRAME = 0.5;
const TICK = 2.25;
const LEAST = 16;
const MOST = 48;
const STEP = 2;
// In letters. A longer text takes a second line before the table gives up its columns, and a drawing has no letters to count.
const WRAPS = 18;
const DRAWN = 8;
const BADGE = 2;
const CONTROLS: ReadonlyMap<string, number> = new Map([
	["button", 3],
	["input", 22],
	["select", 14],
	["textarea", 22],
]);
const ROWS_LOOKED_AT = 200;

function controlsOf<M>(content: Content<M>) {
	const nodes = View.children([content]).flatMap((node) => [...View.nodes(node)]);
	return nodes.reduce((sum, node) => sum + (node._tag === "Element" ? (CONTROLS.get(node.tag) ?? 0) : 0), 0);
}

export function listsBelow<M>(columns: readonly ReadColumn<M>[], lines: readonly Line<M>[], ticks: boolean) {
	const some = lines.slice(0, ROWS_LOOKED_AT);
	let need = FRAME + (ticks ? TICK : 0);
	for (const [place, { look, name }] of columns.entries()) {
		const letters = some.map(({ cells }) => {
			const { content, text = "" } = cells[place] ?? {};
			const width = widthOf(text);
			if (content === undefined || typeof content === "string") {
				return Math.min(WRAPS + BADGE, width);
			}
			const controls = controlsOf(content);
			return controls > 0 ? width + controls : Math.min(WRAPS, width || DRAWN) + BADGE;
		});
		const widest = letters.reduce((most, each) => Math.max(most, each), look.heading === "hidden" ? 0 : Math.min(WRAPS + BADGE, widthOf(name)));
		need += widest * LETTER + PADDING;
	}
	return `table-needs-${Math.min(MOST, Math.max(LEAST, Math.ceil(need / STEP) * STEP))}`;
}
