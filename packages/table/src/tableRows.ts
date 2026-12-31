import type { Html } from "effect/ui/html";
import type { Content } from "#Look.ts";
import type { ReadColumn } from "#readColumns.ts";

interface Drawn<M> {
	readonly chosen: readonly string[];
	readonly columns: readonly ReadColumn<M>[];
	readonly group: ((row: object) => string) | undefined;
	readonly highlighted: ((row: object) => boolean) | undefined;
	readonly idOf: (row: object) => string;
	readonly matching: readonly object[];
	readonly numbers: ReadonlySet<string>;
	readonly onPhone: ((row: object) => Content<M>) | undefined;
	readonly ticks: boolean;
	readonly width: number;
}

type Tick<M> = (input: ReturnType<Html.H<M>["input"]["attr"]>, ids: readonly string[]) => Content<M>;

export function tableRows<M>(h: Html.H<M>, table: Drawn<M>, shown: readonly object[], tick: Tick<M>) {
	const { chosen, columns, group, highlighted, idOf, matching, numbers, onPhone, ticks, width } = table;
	function tickBox(id: string, name: string) {
		const on = chosen.includes(id);
		const box = h.input.checked(on).attrs({ "aria-label": `Choose ${name}`, type: "checkbox" });
		return h.td
			.key("choose")
			.class("table-choose")
			.children(tick(box, on ? chosen.filter((each) => each !== id) : [...chosen, id]));
	}
	function cell(column: ReadColumn<M>, index: number, row: object) {
		const { look, name, show } = column;
		const place = index === 0 ? h.th.attr("scope", "row") : h.td;
		return place
			.key(name)
			.class(numbers.has(name) && "table-number", look.phone === false && "table-wide", look.wraps && "table-wraps")
			.children(show(row));
	}
	function line(row: object) {
		const id = idOf(row);
		const name = columns[0]?.value(row);
		return h.tr
			.key(id)
			.attr("aria-current", highlighted?.(row) === true ? "true" : undefined)
			.children(
				ticks && tickBox(id, typeof name === "string" ? name : id),
				columns.map((column, index) => cell(column, index, row)),
				onPhone !== undefined && h.td.key("phone").class("table-stack").attr("colspan", `${width}`).children(onPhone(row)),
			);
	}
	if (group === undefined) {
		return shown.map(line);
	}
	const sizes = Map.groupBy(matching, group);
	return [...Map.groupBy(shown, group)].flatMap(([name, rows]) => [
		h.tr
			.key(`group ${name}`)
			.class("table-group")
			.children(h.th.attrs({ colspan: `${width}`, scope: "rowgroup" }).children(name, " ", h.small(`${sizes.get(name)?.length}`))),
		...rows.map(line),
	]);
}
