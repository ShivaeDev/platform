import type { Html } from "effect/ui/html";
import { choicesOf } from "#arrange.ts";
import type { Content } from "#Look.ts";
import type { ReadColumn } from "#readColumns.ts";
import type { TableState } from "#TableState.ts";

type Input<M> = ReturnType<Html.H<M>["input"]["attr"]>;
type Button<M> = ReturnType<Html.H<M>["button"]["attr"]>;

interface Tools<M> {
	readonly columns: readonly ReadColumn<M>[];
	readonly matching: number;
	readonly rows: readonly object[];
	readonly search: boolean;
	readonly state: typeof TableState.Type;
}

interface Parts<M> {
	readonly clear: (button: Button<M>) => Button<M>;
	readonly filter: (input: Input<M>, name: string, value: string) => Content<M>;
	readonly searched: (input: Input<M>) => Content<M>;
}

// The browser opens and closes the lists itself, so Escape, a press outside and Android's back work.
export function tableTools<M>(h: Html.H<M>, { columns, matching, rows, search, state }: Tools<M>, { clear, filter, searched }: Parts<M>) {
	const filtered = columns.filter(({ look }) => look.filters === true);
	if (!search && filtered.length === 0) {
		return false;
	}
	function list(column: ReadColumn<M>, index: number) {
		const picked = state.filters[column.name] ?? [];
		const id = h.id(`filter-${index}`);
		return h.div.key(column.name).children(
			h.button
				.class("table-filter")
				.attrs({ "data-picked": picked.length > 0 ? "" : undefined, popovertarget: id, type: "button" })
				.children(column.name, picked.length > 0 && `: ${picked.join(", ")}`),
			h.div
				.class("table-choices")
				.attrs({ id, popover: "auto" })
				.children(
					choicesOf(rows, column, picked).map((value) =>
						h.label.key(value).children(filter(h.input.attr("type", "checkbox"), column.name, value), value),
					),
				),
		);
	}
	return h.div
		.class("table-tools")
		.children(
			search && searched(h.input.attrs({ "aria-label": "Search", placeholder: "Search", type: "search" })),
			filtered.map(list),
			matching < rows.length && clear(h.button.class("table-clear").attr("type", "button")).children("Clear"),
			h.output.children(matching < rows.length ? `${matching} of ${rows.length}` : `${rows.length}`),
		);
}
