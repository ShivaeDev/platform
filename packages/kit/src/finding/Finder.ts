import { Effect, Predicate, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Combobox as Headless } from "effect/ui/kit";
import { ChevronDownIcon } from "@shivaedev/icon/ChevronDownIcon.ts";
import { chosenChips } from "#finding/chosenChips.ts";
import { escapesAround } from "#finding/escapesAround.ts";
import { foundList } from "#finding/foundList.ts";
import { foundName } from "#finding/foundName.ts";
import { Heard } from "#finding/Heard.ts";
import { heardPick } from "#finding/heardPick.ts";
import type { Offered } from "#finding/offered.ts";
import { Typing, typedLine } from "#finding/typedLine.ts";

const NONE = "null";
const CLOSED = { erases: false, open: false, said: "", typed: null, wasOpen: false };
const EscapeAround = Command.make("kit/EscapeAround", {}, () => Effect.as(escapesAround, Heard.Ignored()));

// Keeps what is typed and whether the list is open. What is chosen belongs to the page, and shows through until somebody types.
// Effect says that the field is empty after its text has changed, so `wasOpen` tells how it was before: emptying the closed field chooses none
// where that is a choice, and in the open one it only takes back what was typed.
export const Finder = Html.component({
	events: UiSchema.TaggedEnum({ Picked: { values: Schema.Array(Schema.String) } }),
	message: Heard,
	model: Schema.Struct({
		erases: Schema.Boolean,
		open: Schema.Boolean,
		said: Schema.String,
		typed: Schema.NullOr(Schema.String),
		wasOpen: Schema.Boolean,
	}),
	name: "Finder",
	props: Schema.Struct({
		attributes: Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
		elsewhere: Schema.Array(Schema.String),
		offered: Schema.declare((is): is is Offered => Predicate.isObject(is)),
		several: Schema.Boolean,
	}),
	restore: false,
}).make({
	init: () => CLOSED,
	update: {
		Asked: ($, { open }) => $.evolve({ open, said: open ? "" : $.model.said, typed: open ? ($.model.typed ?? "") : null }),
		Cleared: ($) => ($.model.wasOpen || !$.props.offered.hasNone ? $.model : $.emit({ _tag: "Picked", values: [NONE] })),
		Escaped: ($) => $.run(EscapeAround.make()),
		Ignored: ($) => $.model,
		// A name that somebody typed to its end and left is as good as picked.
		Left: ($) => {
			const { offered, several } = $.props;
			const values = offered.chosen.map(({ value }) => value);
			const one = offered.called($.model.typed ?? "");
			const left = $.set(CLOSED);
			return one === undefined || values.includes(one.value) ? left : left.emit({ _tag: "Picked", values: [...(several ? values : []), one.value] });
		},
		Picked: ($, { said, values }) => $.evolve({ said }).emit({ _tag: "Picked", values }),
		Released: ($) => $.evolve({ erases: false }),
		Tapped: ($) => ($.props.several ? $.model : $.run(HtmlCommand.blur(Typing, () => Heard.Ignored()))),
		Typed: ($, { text }) => $.evolve({ erases: text === "", open: true, said: "", typed: text, wasOpen: $.model.open }),
	},
	view: (h, { erases, open, said, typed }) => {
		const { attributes, elsewhere, offered, several } = h.props;
		const { chosen } = offered;
		const name = several ? "" : (chosen[0]?.label ?? "");
		const { count, items } = offered.finds(typed ?? "");
		const values = chosen.map(({ value }) => value);
		const known = [...chosen, ...items.filter(({ value }) => !values.includes(value))];
		const chosenId = several && values.length > 0 && `${attributes.id}-chosen`;
		const line = typedLine(h, {
			attributes: {
				...attributes,
				"aria-describedby": [chosenId, attributes["aria-describedby"]].filter(Boolean).join(" ") || undefined,
				placeholder: chosenId ? "Add another" : name,
			},
			erases,
			findsNothing: open && items.length === 0,
		});
		return Headless(h, {
			onEmit: {
				Highlighted: () => Heard.Ignored(),
				Picked: (picks) => heardPick(picks, { erases, known, several, values }),
				RequestedClose: ({ reason }) => (reason === "focus-out" || reason === "outside-press" ? Heard.Left() : Heard.Asked({ open: false })),
				RequestedInputValue: ({ inputValue, reason }) => (reason === "input-change" ? Heard.Typed({ text: inputValue }) : Heard.Ignored()),
				RequestedOpen: () => Heard.Asked({ open: true }),
				Settled: () => Heard.Ignored(),
			},
			props: {
				anchor: attributes.id,
				autoHighlight: true,
				filteredItems: items,
				inputValue: typed ?? name,
				items: known,
				multiple: several,
				open,
				sideOffset: 4,
				value: several ? values : (values[0] ?? null),
			},
			view: (parts) =>
				parts.inputGroup(h.div.class("kit-select kit-search")).children(
					several
						? parts.chips(h.div.class("kit-input kit-search-several")).children(chosenChips(h, parts, chosen), parts.input(line))
						: parts.input(line).attr("aria-required", attributes["aria-required"] === "true" ? "true" : undefined),
					chosenId
						&& h.span
							.attrs({ hidden: "", id: chosenId })
							.key("chosen")
							.children(`Chosen: ${chosen.map(({ label }) => label).join(", ")}.`),
					several && h.span.class("kit-hidden").attr("role", "status").key("said").children(said),
					ChevronDownIcon(h),
					foundList(h, parts, { count, elsewhere: foundName(elsewhere, typed, items.length === 0), isTyped: typed !== null, items }),
				),
		});
	},
});
