import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { ClosesBehind } from "#ClosesBehind.ts";
import { Sort, TableState, wordsPicked } from "#TableState.ts";

const Message = UiSchema.TaggedEnum({
	Cleared: {},
	Filtered: { key: Schema.String, on: Schema.Boolean, words: Schema.String },
	Opened: {},
	Searched: { words: Schema.String },
	Sorted: { sort: Sort },
	Ticked: { on: Schema.Boolean, rows: Schema.Array(Schema.String) },
	Unticked: {},
});

// "Clear" and "Choose none" go away when they are pressed, and "Show more" stands under what it shows, so focus moves on.
const Tools = Html.ref("TableTools", "div");
const FirstMore = Html.ref("TableFirstMore", "tr");
const TickAll = Html.ref("TableTickAll", "input");
function noop() {
	return Component.noop;
}

// Knows how a person arranged the table. The rows and what they show stay in the view.
export const TableBehavior = Html.component({
	message: Message,
	model: TableState,
	name: "Table",
}).make({
	init: () => ({ filters: [], open: false, search: "", sort: null, ticked: [] }),
	parts: (p, model) => ({
		clear: p.part("button", (button) => button.on("click", Message.Cleared())),
		filter: p.part("input", (input, key: string, words: string) => {
			const on = wordsPicked(model, key).includes(words);
			return input.checked(on).on("change", ({ checked }) => Message.Filtered({ key, on: checked, words }));
		}),
		firstMore: p.part("tr", (row) => row.ref(FirstMore).attr("tabindex", "-1")),
		list: p.part("div", (list) => list.onMount(ClosesBehind())),
		listId: (key: string) => p.id("filter", key),
		more: p.part("button", (button) => button.on("click", Message.Opened())),
		root: p.part("div", (root) => root),
		search: p.part("input", (input) => input.value(model.search).on("input", ({ value }) => Message.Searched({ words: value }))),
		sort: p.part("button", (button, next: typeof Sort.Type) => button.on("click", Message.Sorted({ sort: next }))),
		state: model,
		tick: p.part("input", (input, rows: readonly string[]) => input.on("change", ({ checked }) => Message.Ticked({ on: checked, rows: [...rows] }))),
		tickAll: p.part("input", (input, rows: readonly string[]) =>
			input.ref(TickAll).on("change", ({ checked }) => Message.Ticked({ on: checked, rows: [...rows] })),
		),
		tools: p.part("div", (tools) => tools.ref(Tools).attr("tabindex", "-1")),
		untick: p.part("button", (button) => button.on("click", Message.Unticked())),
	}),
	update: {
		Cleared: ($) => $.evolve({ filters: [], search: "" }).run(HtmlCommand.focus(Tools, noop)),
		Filtered: ($, { key, on, words }) => {
			const others = $.model.filters.filter((each) => each.key !== key || each.words !== words);
			return $.evolve({ filters: on ? [...others, { key, words }] : others });
		},
		Opened: ($) => ($.model.open ? $.evolve({ open: false }) : $.evolve({ open: true }).run(HtmlCommand.focus(FirstMore, noop))),
		Searched: ($, { words }) => $.evolve({ search: words }),
		Sorted: ($, { sort }) => $.evolve({ sort }),
		Ticked: ($, { on, rows }) => {
			const given = new Set(rows);
			const others = $.model.ticked.filter((each) => !given.has(each));
			return $.evolve({ ticked: on ? [...others, ...rows] : others });
		},
		Unticked: ($) => $.evolve({ ticked: [] }).run(HtmlCommand.focus(TickAll, noop)),
	},
});
