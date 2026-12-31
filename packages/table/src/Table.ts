import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { arrange, sorts } from "#arrange.ts";
import type { Column, Fields, Own } from "#Fields.ts";
import type { Content } from "#Look.ts";
import { fieldsOf, isColumn, ownColumn, type ReadColumn } from "#readColumns.ts";
import { TableBehavior } from "#TableBehavior.ts";
import type { OptionsFor, OptionsWithId } from "#TableOptions.ts";
import { tableRows } from "#tableRows.ts";
import { tableTools } from "#tableTools.ts";

type Needs<C> = C extends Column<infer R> ? R : never;
type Placed<M> = ReturnType<Html.H<M>["div"]["attr"]>;

const HEARD = { down: "descending", up: "ascending" } as const;

export function Table<M, Row, const C extends readonly (Column<unknown> | false)[], const P extends Content<M> = never>(
	h: Html.H<M>,
	rows: readonly Row[],
	options: OptionsFor<M, NoInfer<Row>, P>,
	columns: (columns: Fields<M, NoInfer<Row>>, own: Own<M, NoInfer<Row>>) => C,
): View.WithRequirements<Placed<M>, Needs<C[number]> | View.Requirements<P>>;
export function Table<M>(
	h: Html.H<M>,
	rows: readonly object[],
	options: OptionsWithId<M, object, Content<M>>,
	columnsOf: (columns: Fields<M, object>, own: Own<M, object>) => readonly unknown[],
) {
	const { empty = "Nothing here yet.", group, highlighted, key, label, onChoose, onPhone, search = false, showFirst } = options;
	const columns = columnsOf(fieldsOf<M>(), ownColumn).filter(isColumn<M>);
	const places = new Map(rows.map((row, place) => [row, place]));
	function idOf(row: object) {
		return `${options.id === undefined ? Reflect.get(row, "id") : options.id(row, places.get(row) ?? 0)}`;
	}
	const present = new Set(rows.map(idOf));
	const chosen = (options.chosen ?? []).filter((id) => present.has(id));
	const starts = columns.find(({ look }) => look.sorted !== undefined);
	const numbers = new Set(columns.filter(({ value }) => rows.some((row) => typeof value(row) === "number")).map(({ name }) => name));
	const width = columns.length + (onChoose === undefined ? 0 : 1);
	const behavior = TableBehavior(h, {
		key: key ?? label,
		onEmit: { Chose: ({ ids }) => onChoose?.(ids) },
		props: { first: starts?.name ?? null, way: starts?.look.sorted ?? "up" },
		view: ({ clear, filter, more, root, search: searched, sort, state, tick }) => {
			const matching = arrange(rows, columns, state);
			const limit = showFirst === undefined || state.open || matching.length <= showFirst + 1 ? matching.length : showFirst;
			const ids = matching.map(idOf);
			const allTicked = ids.length > 0 && ids.every((id) => chosen.includes(id));
			function heading(column: ReadColumn<M>) {
				const { headed, phone, wraps } = column.look;
				const way = state.sort?.name === column.name ? state.sort.way : undefined;
				const cell = h.th
					.key(column.name)
					.class(numbers.has(column.name) && "table-number", phone === false && "table-wide", wraps && "table-wraps")
					.attr("scope", "col");
				if (headed === false) {
					return cell.children(h.span.class("table-heard").children(column.name));
				}
				if (!sorts(column, rows)) {
					return cell.children(column.name);
				}
				return cell
					.attr("aria-sort", way === undefined ? "none" : HEARD[way])
					.children(sort(h.button.attrs({ "data-way": way, type: "button" }), column.name).children(column.name));
			}
			const everything = h.input.attrs({ "aria-label": "Choose all", type: "checkbox" }).checked(allTicked);
			const head = h.tr.children(
				onChoose !== undefined
					&& h.th
						.key("choose")
						.class("table-choose")
						.children(tick(everything, allTicked ? chosen.filter((id) => !ids.includes(id)) : [...new Set([...chosen, ...ids])])),
				columns.map(heading),
			);
			const body = tableRows(
				h,
				{ chosen, columns, group, highlighted, idOf, matching, numbers, onPhone, ticks: onChoose !== undefined, width },
				matching.slice(0, limit),
				tick,
			);
			const nothing = h.tr.key("nothing").children(
				h.td
					.attr("colspan", `${width}`)
					.class("table-nothing")
					.children("Nothing matches. ", clear(h.button.attr("type", "button")).children("Show everything")),
			);
			return root(h.div.class("table-frame")).children(
				tableTools(h, { columns, matching: matching.length, rows, search, state }, { clear, filter, searched }),
				h.div.class("table-scroll").children(
					h.table
						.class(onPhone !== undefined && "table-stacks")
						.attr("aria-label", label)
						.children(h.thead.children(head), h.tbody.children(matching.length === 0 ? nothing : body)),
				),
				showFirst !== undefined
					&& matching.length > showFirst + 1
					&& more(h.button.class("table-more").attr("type", "button")).children(
						state.open ? "Show fewer" : `Show ${matching.length - showFirst} more`,
					),
			);
		},
	});
	return h.div.class("table-root").children(rows.length === 0 ? h.p.class("table-empty").children(empty) : behavior);
}
