import type { Html } from "effect/ui/html";
import type { ArrangedTable } from "#arrangeTable.ts";
import { heard } from "#heard.ts";
import type { Content } from "#Look.ts";
import { ownKeys } from "#ownKeys.ts";
import type { ReadColumn } from "#ReadColumn.ts";
import type { Line } from "#readRows.ts";
import { widthOf } from "#widthOf.ts";

const LONG = 24;

function isLong(text: string) {
	return text.length > LONG / 2 && widthOf(text) > LONG;
}

type Row<M> = ReturnType<Html.H<M>["tr"]["attr"]>;
type Input<M> = ReturnType<Html.H<M>["input"]["attr"]>;

interface Asked {
	readonly group: ((row: object) => string) | undefined;
	readonly hasTicks: boolean;
}

interface Parts<M> {
	readonly firstMore: (row: Row<M>) => Row<M>;
	readonly tick: (input: Input<M>, rows: readonly string[]) => Content<M>;
}

export function tableRows<M>(h: Html.H<M>, table: ArrangedTable<M>, { group, hasTicks }: Asked, { firstMore, tick }: Parts<M>) {
	const { columns, hidden, matching, numbers, order, shown, ticks } = table;
	const more = hidden > 0 ? shown[matching.length - hidden] : undefined;
	function box({ cells, key }: Line<M>, place: number) {
		const on = ticks.has(key);
		const input = h.input.checked(on).attrs({ "aria-label": `Choose ${cells[0]?.text || `row ${place + 1}`}`, type: "checkbox" });
		return h.td
			.key(" choose")
			.class("table-choose")
			.children(h.label.class("table-tick").children(tick(input, [key])));
	}
	function cell({ key, look, name }: ReadColumn<M>, place: number, line: Line<M>) {
		const { content, text = "" } = line.cells[place] ?? {};
		const number = numbers.has(key);
		const missing = content === undefined && look.none === undefined;
		return (place === 0 ? h.th.attr("scope", "row") : h.td)
			.key(key)
			.class(
				number && "table-number",
				!number && isLong(text) && "table-wraps",
				look.heading === "hidden" && "table-act",
				missing && "table-missing",
				key === order?.key && "table-sorted",
			)
			.attr("data-name", look.heading === "hidden" ? undefined : name)
			.children(
				missing ? [h.span.attr("aria-hidden", "true").children("–"), heard(h, "No value")] : ownKeys(content ?? look.none, `${line.key} ${key}`),
			);
	}
	function row(line: Line<M>, place: number) {
		const plain = h.tr.key(`row ${line.key}`);
		return (line === more ? firstMore(plain) : plain).children(
			hasTicks && box(line, place),
			columns.map((column, at) => cell(column, at, line)),
		);
	}
	if (group === undefined) {
		return h.tbody.children(shown.map(row));
	}
	function groupOf(line: Line<M>) {
		return group?.(line.row) ?? "";
	}
	const sizes = Map.groupBy(matching, groupOf);
	// Each group has a body of its own, so that its heading counts for its rows alone.
	return [...Map.groupBy(shown, groupOf)].map(([name, lines]) => {
		const size = sizes.get(name)?.length ?? 0;
		const heading = h.th
			.attrs({ colspan: `${columns.length + (hasTicks ? 1 : 0)}`, scope: "rowgroup" })
			.children(h.bdi(name), " ", h.small(`${size}`, heard(h, size === 1 ? " row" : " rows")));
		return h.tbody.key(name).children(h.tr.key(" heading").class("table-group").children(heading), lines.map(row));
	});
}
