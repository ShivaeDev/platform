import type { Html } from "effect/ui/html";
import { hasOrder } from "#arrange.ts";
import type { ArrangedTable } from "#arrangeTable.ts";
import { heard } from "#heard.ts";
import type { Content } from "#Look.ts";
import { HEARD } from "#orderInWords.ts";
import type { ReadColumn } from "#ReadColumn.ts";
import type { Sort } from "#TableState.ts";

interface Parts<M> {
	readonly sort: (button: ReturnType<Html.H<M>["button"]["attr"]>, next: typeof Sort.Type) => ReturnType<Html.H<M>["button"]["attr"]>;
	readonly tickAll: (input: ReturnType<Html.H<M>["input"]["attr"]>, rows: readonly string[]) => Content<M>;
}

type Way = keyof typeof HEARD;

// Up, down, and then back to the first order. Where the column has that order, a press turns it around.
function nextSort(key: string, now: Way | undefined, first: Way | undefined, pressed: boolean) {
	const back = first === undefined ? now === "down" : pressed && now !== undefined;
	return back ? null : ({ key, way: (first ?? now) === "up" ? "down" : "up" } as const);
}

export function tableHead<M>(h: Html.H<M>, table: ArrangedTable<M>, hasTicks: boolean, { sort, tickAll }: Parts<M>) {
	const { columns, first, lines, matching, numbers, order, sorts, state, ticks } = table;
	const ticked = matching.filter(({ key }) => ticks.has(key)).length;
	const all = ticked > 0 && ticked === matching.length;
	function heading({ key, look, name }: ReadColumn<M>, place: number) {
		const cell = h.th
			.key(key)
			.class(numbers.has(key) && "table-number")
			.attr("scope", "col");
		if (look.heading === "hidden") {
			return cell.class("table-silent").children(heard(h, name));
		}
		if (!(sorts && hasOrder(lines, place))) {
			return cell.children(name);
		}
		const way = order?.key === key ? order.way : undefined;
		const next = nextSort(key, way, first?.key === key ? first.way : undefined, state.sort !== null);
		return cell
			.attr("aria-sort", way === undefined ? "none" : HEARD[way])
			.children(sort(h.button.class("table-press").attrs({ "data-way": way, type: "button" }), next).children(name));
	}
	const box = h.input
		.attrs({ "aria-label": "Choose all", type: "checkbox" })
		.checked(all)
		.prop("indeterminate", ticked > 0 && !all);
	const keys = matching.map(({ key }) => key);
	return h.tr.children(
		hasTicks
			&& h.th
				.key(" choose")
				.class("table-choose")
				.children(h.label.class("table-tick").children(tickAll(box, keys))),
		columns.map(heading),
	);
}
