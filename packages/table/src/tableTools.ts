import type { Html } from "effect/ui/html";
import { choicesFor } from "#arrange.ts";
import type { ArrangedTable } from "#arrangeTable.ts";
import { DownloadButton } from "#DownloadButton.ts";
import { heard } from "#heard.ts";
import type { Content } from "#Look.ts";
import { wordsPicked } from "#TableState.ts";

type Box<M> = ReturnType<Html.H<M>["div"]["attr"]>;
type Button<M> = ReturnType<Html.H<M>["button"]["attr"]>;
type Input<M> = ReturnType<Html.H<M>["input"]["attr"]>;

interface Asked {
	readonly downloads: boolean;
	readonly group: ((row: object) => string) | undefined;
	readonly label: string;
	readonly search: boolean;
}

interface Parts<M> {
	readonly clear: (button: Button<M>) => Button<M>;
	readonly filter: (input: Input<M>, key: string, words: string) => Content<M>;
	readonly list: (box: Box<M>) => Box<M>;
	readonly listId: (key: string) => string;
	readonly search: (input: Input<M>) => Content<M>;
	readonly tools: (box: Box<M>) => Box<M>;
}

const SEARCH = {
	"aria-label": "Search",
	autocapitalize: "off",
	autocorrect: "off",
	enterkeyhint: "search",
	placeholder: "Search",
	type: "search",
} as const;

// The browser opens and closes the lists itself, so Escape, a press outside and Android's back work.
export function tableTools<M>(h: Html.H<M>, table: ArrangedTable<M>, asked: Asked, parts: Parts<M>) {
	const { columns, lines, matching, state } = table;
	const { label } = asked;
	const search = asked.search || state.search !== "";
	const lists = columns.map(({ key, look, name }, place) => {
		const picked = wordsPicked(state, key);
		if (look.filters !== true && picked.length === 0) {
			return false;
		}
		const id = parts.listId(key);
		return parts.list(h.div.key(key)).children(
			h.button
				.class("table-press table-filter")
				.attrs({ "data-picked": picked.length > 0 ? "" : undefined, popovertarget: id, type: "button" })
				.children(heard(h, "Filter by "), name, picked.length > 0 && [": ", h.bdi(picked.join(", "))]),
			h.div
				.class("table-choices")
				.attrs({ "aria-label": name, id, popover: "auto", role: "group", tabindex: "-1" })
				.children(
					choicesFor(lines, place, picked).map((words) =>
						h.label.key(words).children(parts.filter(h.input.attr("type", "checkbox"), key, words), h.bdi(words)),
					),
				),
		);
	});
	if (!(asked.downloads || search) && lists.every((list) => list === false)) {
		return false;
	}
	const narrowed = matching.length < lines.length;
	// Said when a person narrows the table, and not for each row that arrives.
	const said = narrowed ? `${matching.length} of ${lines.length} rows` : "All rows";
	return parts.tools(h.div.class("table-tools").attrs({ "aria-label": `Find in ${label}`, role: "group" })).children(
		search && parts.search(h.input.attrs(SEARCH)),
		lists,
		narrowed && parts.clear(h.button.class("table-press table-clear").attr("type", "button")).children("Clear"),
		h.span
			.class("table-count", !narrowed && "table-total")
			.attr("aria-hidden", "true")
			.children(narrowed ? `${matching.length} of ${lines.length}` : `${lines.length}`),
		asked.downloads
			&& DownloadButton(h, {
				props: {
					name: label,
					shown: () => ({ group: asked.group, table }),
					words: `Save ${matching.length} ${matching.length === 1 ? "row" : "rows"} for Excel`,
				},
			}),
		h.output.class("table-heard").children(said),
	);
}
