import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TableState } from "#TableState.ts";

const Message = UiSchema.TaggedEnum({
	Cleared: {},
	Filtered: { name: Schema.String, on: Schema.Boolean, value: Schema.String },
	Opened: {},
	Searched: { words: Schema.String },
	Sorted: { name: Schema.String },
	Ticked: { ids: Schema.Array(Schema.String) },
});
const Events = UiSchema.TaggedEnum({ Chose: { ids: Schema.Array(Schema.String) } });

const NEXT = { down: "up", up: "down" } as const;

// Knows how a person arranged the table. The rows and what they show stay in the view.
export const TableBehavior = Html.component({
	events: Events,
	message: Message,
	model: TableState,
	name: "Table",
	props: Schema.Struct({ first: Schema.NullOr(Schema.String), way: Schema.Literals(["down", "up"]) }),
	restore: false,
}).make({
	init: ({ props: { first, way } }) => ({ filters: {}, open: false, search: "", sort: first === null ? null : { name: first, way } }),
	parts: (p, model) => ({
		clear: p.part("button", (button) => button.on("click", Message.Cleared())),
		filter: p.part("input", (input, name: string, value: string) => {
			const on = model.filters[name]?.includes(value) ?? false;
			return input.checked(on).on("change", Message.Filtered({ name, on: !on, value }));
		}),
		more: p.part("button", (button) => button.on("click", Message.Opened())),
		root: p.part("div", (root) => root),
		search: p.part("input", (input) => input.value(model.search).on("input", ({ value }) => Message.Searched({ words: value }))),
		sort: p.part("button", (button, name: string) => button.on("click", Message.Sorted({ name }))),
		state: model,
		tick: p.part("input", (input, ids: readonly string[]) => input.on("change", Message.Ticked({ ids: [...ids] }))),
	}),
	update: {
		Cleared: ($) => $.evolve({ filters: {}, search: "" }),
		Filtered: ($, { name, on, value }) => {
			const before = $.model.filters[name] ?? [];
			const picked = on ? [...before, value] : before.filter((each) => each !== value);
			return $.evolve({ filters: { ...$.model.filters, [name]: picked } });
		},
		Opened: ($) => $.evolve({ open: !$.model.open }),
		Searched: ($, { words }) => $.evolve({ search: words }),
		Sorted: ($, { name }) => $.evolve({ sort: { name, way: $.model.sort?.name === name ? NEXT[$.model.sort.way] : "up" } }),
		Ticked: ($, { ids }) => $.emit(Events.Chose({ ids })),
	},
});
