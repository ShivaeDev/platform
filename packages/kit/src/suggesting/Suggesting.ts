import { Array, Schema } from "effect";
import { type Component, Mount, type View } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Positioning } from "effect/ui/kit";
import { trusted } from "#adapters/trusted.ts";
import { begunAt, withSpace } from "#suggesting/begunAt.ts";
import { Hears, HearsWriting } from "#suggesting/Hears.ts";
import { heardKey } from "#suggesting/heardKey.ts";
import { Inserts, suggestingBox } from "#suggesting/Inserts.ts";
import type { Suggests } from "#suggesting/Suggests.ts";
import { saidOf } from "#suggesting/saidOf.ts";

const NOTHING = { active: 0, caret: -1, said: "", text: "" };

const offerRef = Html.ref("Suggesting.offer", "div");

type Box = Component.PartBuilder<View.Tags<Html.Elements, typeof Hears.Type>["input"]>;

export const Suggesting = Html.component({
	message: Hears,
	model: Schema.Struct({ active: Schema.Number, caret: Schema.Number, said: Schema.String, scrolled: Schema.Number, text: Schema.String }),
	name: "Suggesting",
	props: Schema.Struct({ id: Schema.String, suggests: Schema.declare((is): is is Suggests => Array.isArray(is)) }),
	restore: false,
}).make({
	init: () => ({ ...NOTHING, scrolled: 0 }),
	parts: (p, { active, caret, said, scrolled, text }) => {
		const { id, suggests } = p.props;
		const begun = begunAt(suggests, text, caret);
		const offers = begun?.offers ?? [];
		const isOpen = offers.length > 0;
		const list = `${id}-suggests`;
		const beginning = `${id}-begins`;
		const place = Positioning.trackArgs(
			{ align: "start", sideOffset: 4 },
			{ anchorSelector: `[id="${beginning}"]`, collisionAvoidance: Positioning.dropdownCollisionAvoidance, side: "bottom" },
		);
		return {
			box: p.part(["input", "textarea"], (box) =>
				trusted<Box>(box)
					.ref(suggestingBox)
					.attrs({
						"aria-activedescendant": isOpen ? `${list}-${active}` : undefined,
						"aria-autocomplete": "list",
						"aria-controls": isOpen ? list : undefined,
					})
					.on("blur", Hears.Closed())
					.on("keydown", (press) => (isOpen ? heardKey(press, active, offers.length - 1) : undefined), { preventDefault: true })
					.onMount(HearsWriting()),
			),
			list: p.part("div", (div) =>
				div
					.popover("manual", true)
					.attrs({
						"aria-label": "Suggestions",
						"data-swipe-ignore": "",
						id: list,
						role: "listbox",
						style: Positioning.positionerStyle(place.positionMethod),
					})
					.onMount(Positioning.TrackPosition(place).pipe(Mount.map(() => Hears.Drawn()))),
			),
			offer: p.part("div", (div, at: number) =>
				div
					.ref(offerRef.at(`${list}-${at}`))
					.attrs({
						"aria-selected": at === active ? "true" : "false",
						"data-highlighted": at === active ? "" : undefined,
						id: `${list}-${at}`,
						role: "option",
					})
					.on("mousedown", () => undefined, { preventDefault: "always" })
					.on("click", Hears.Took({ at })),
			),
			offers,
			said: saidOf(offers, active) || (said !== "" && `${said.trim()} written`),
			// A box does not tell where in it somebody writes, so the same text stands behind it up to there. The list hangs on that place: a long text
			// may be higher than the screen, and a dialog cuts off what hangs below it.
			written: { before: text.slice(0, begun?.start), id: beginning, style: `translate: 0 ${-scrolled}px` },
		};
	},
	update: {
		Closed: ($) => $.evolve(NOTHING),
		Drawn: ($) => $.model,
		Highlighted: ($, { at }) =>
			$.evolve({ active: at }).run(
				HtmlCommand.scrollIntoView(offerRef.at(`${$.props.id}-suggests-${at}`), () => Hears.Drawn(), { block: "nearest" }),
			),
		// Only writing opens the list. Whoever walks through what is written keeps the arrow keys and Enter.
		MovedCaret: ($, { caret }) =>
			caret === $.model.caret ? $.model : $.evolve({ ...NOTHING, caret, said: $.model.caret === -1 ? $.model.said : "" }),
		Scrolled: ($, { scrolled }) => $.evolve({ scrolled }),
		Took: ($, { at }) => {
			const { caret, text } = $.model;
			const begun = begunAt($.props.suggests, text, caret);
			const offer = begun?.offers[at];
			if (begun === undefined || offer === undefined) {
				return $.evolve(NOTHING);
			}
			const inserted = withSpace(offer.inserts, text.slice(begun.end));
			return $.evolve({ ...NOTHING, said: inserted }).run(Inserts.make({ before: text, end: begun.end, start: begun.start, text: inserted }));
		},
		Wrote: ($, { caret, text }) => $.evolve({ active: 0, caret, said: (said) => (text.slice(0, caret).endsWith(said) ? said : ""), text }),
	},
});
