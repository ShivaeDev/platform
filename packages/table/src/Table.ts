import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { arrangeTable } from "#arrangeTable.ts";
import type { Column } from "#Column.ts";
import type { Columns } from "#Columns.ts";
import type { Content } from "#Look.ts";
import { listsBelow } from "#listsBelow.ts";
import { nothingMatches } from "#nothingMatches.ts";
import { orderInWords } from "#orderInWords.ts";
import { readColumns } from "#readColumns.ts";
import { readRows } from "#readRows.ts";
import { TableBehavior } from "#TableBehavior.ts";
import type { OptionsFor, OptionsWithTicks } from "#TableOptions.ts";
import { tableHead } from "#tableHead.ts";
import { tableRows } from "#tableRows.ts";
import { tableTools } from "#tableTools.ts";
import { tickedBar } from "#tickedBar.ts";

type Needs<C> = C extends Column<infer R> ? R : never;
type Placed<M> = ReturnType<Html.H<M>["div"]["attr"]>;

export function Table<
	M,
	Row,
	const C extends readonly (Column<unknown> | false | null | undefined)[],
	const E extends Content<M> = never,
	const T extends Content<M> = never,
>(
	h: Html.H<M>,
	rows: readonly Row[],
	options: OptionsFor<NoInfer<Row>, E, T>,
	columns: (column: Columns<M, NoInfer<Row>>) => C,
): View.WithRequirements<Placed<M>, Needs<C[number]> | View.Requirements<E> | View.Requirements<T>>;
export function Table<M>(
	h: Html.H<M>,
	rows: readonly { readonly id?: number | string }[],
	options: OptionsWithTicks<object, Content<M>, Content<M>>,
	columnsOf: (column: never) => readonly unknown[],
) {
	const { downloads = false, empty = "Nothing here yet.", group, key, label, search = false, ticked: whatToDo } = options;
	const hasTicks = whatToDo !== undefined;
	const columns = readColumns<M>(columnsOf);
	let read: ReturnType<typeof readRows<M>> | undefined;
	const behavior = TableBehavior(h, {
		fallback: () => h.p.class("table-empty").attr("role", "alert").children("This table can't be shown."),
		key: key ?? label,
		view: ({ clear, firstMore, more, root, state, tick, untick, ...parts }) => {
			// Read in here, so that a function of a column that fails takes this table alone and not the page around it.
			read ??= readRows(rows, columns);
			const table = arrangeTable(columns, read, options, state);
			const { hidden, lines, matching } = table;
			const tools = tableTools(h, table, { downloads, group, label, search }, { ...parts, clear });
			if (lines.length === 0) {
				// The rows may be back in a moment, and a person may be typing.
				const busy = state.search !== "" || state.filters.length > 0;
				return root(h.div.class("table-frame")).children(busy && tools, h.div.class("table-empty").children(empty));
			}
			const body =
				matching.length === 0
					? nothingMatches(h, columns.length + (hasTicks ? 1 : 0), clear)
					: tableRows(h, table, { group, hasTicks }, { firstMore, tick });
			return root(h.div.class("table-frame", listsBelow(columns, lines, hasTicks))).children(
				tools,
				table.sorts && h.output.class("table-heard").children(orderInWords(table)),
				h.div
					.class("table-scroll")
					.children(h.table.attr("aria-label", label).children(h.thead.children(tableHead(h, table, hasTicks, parts)), body)),
				hidden > 0
					&& more(h.button.class("table-press table-more").attr("type", "button")).children(state.open ? "Show fewer" : `Show ${hidden} more`),
				tickedBar(h, table, whatToDo, untick),
			);
		},
	});
	return h.div.class("table-root").children(behavior);
}
