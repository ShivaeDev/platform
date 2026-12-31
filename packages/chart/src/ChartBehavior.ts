import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { FollowPointer, Pointer } from "#FollowPointer.ts";
import { movedBy } from "#movedBy.ts";
import { pointedRow } from "#pointedRow.ts";
import { MarkedRow, markedAt, RowIdentity, whereIs } from "#rowIdentity.ts";

export const Message = UiSchema.TaggedEnum({
	BlurredChart: {},
	ClickedMark: { name: Schema.String },
	FocusedPlot: {},
	PressedKey: { index: Schema.Int },
});
const Events = UiSchema.TaggedEnum({ Picked: { index: Schema.Int } });
const Props = Schema.Struct({
	kept: Schema.NullOr(Schema.Int),
	rows: Schema.Array(RowIdentity),
	sideways: Schema.Boolean,
	stops: Schema.Array(Schema.Number),
});
type Props = typeof Props.Type;
type Marked = typeof MarkedRow.Type | null;

// Where the keyboard is: the row that the page keeps marked, the one the person read last, or the newest. If theirs is gone, its neighbor.
function placeOf({ kept, rows }: Props, place: Marked) {
	const last = rows.length - 1;
	return kept ?? (place === null ? last : (whereIs(rows, place) ?? Math.min(place.index, last)));
}

export const ChartBehavior = Html.component({
	events: Events,
	message: Schema.Union([Message, Pointer]),
	model: Schema.Struct({
		hidden: Schema.Array(Schema.String),
		marked: Schema.NullOr(MarkedRow),
		// Outlives the mark, so that Escape, another window or the way back from a link cost nobody their row.
		place: Schema.NullOr(MarkedRow),
	}),
	name: "Chart",
	props: Props,
	restore: ({ hidden, place }) => ({ hidden, marked: null, place }),
}).make({
	init: () => ({ hidden: [], marked: null, place: null }),
	parts: (p, { hidden, marked, place }) => {
		const { rows, sideways } = p.props;
		const last = rows.length - 1;
		const active = whereIs(rows, marked);
		const current = active ?? placeOf(p.props, place);
		function onKey(pressed: Parameters<typeof movedBy>[0]) {
			if (pressed.key === "Escape") {
				return active === undefined ? undefined : Pointer.LeftPointer();
			}
			const index = movedBy(pressed, current, { last, sideways });
			return index === undefined ? undefined : Message.PressedKey({ index });
		}
		return {
			active,
			aimed: marked?.stood ?? undefined,
			box: p.part("div", (box) => box.onMount(FollowPointer())),
			current,
			hidden,
			plot: p.part("div", (plot, words: (index: number) => string) =>
				plot
					.attrs({
						"aria-roledescription": "chart slider",
						"aria-valuemax": `${last + 1}`,
						"aria-valuemin": last < 0 ? "0" : "1",
						"aria-valuenow": `${current + 1}`,
						"aria-valuetext": words(current),
						role: "slider",
						tabindex: "0",
					})
					.on("focus", ({ focusVisible }) => (focusVisible ? Message.FocusedPlot() : undefined))
					.on("keydown", onKey, { preventDefault: true }),
			),
			root: p.part("div", (root) => root.on("focusout", ({ within }) => (within ? undefined : Message.BlurredChart()))),
			toggle: p.part("button", (button, name: string) => button.on("click", Message.ClickedMark({ name }))),
		};
	},
	update: {
		BlurredChart: ($) => $.evolve({ marked: null }),
		ClickedMark: ($, { name }) =>
			$.evolve({ hidden: (hidden) => (hidden.includes(name) ? hidden.filter((each) => each !== name) : [...hidden, name]) }),
		FocusedPlot: ($) => {
			const { marked, place } = $.model;
			return $.evolve({ marked: markedAt($.props.rows, whereIs($.props.rows, marked) ?? placeOf($.props, place), null) });
		},
		LeftPointer: ($) => $.evolve({ marked: null }),
		MovedPointer: ($, spot) => $.evolve({ marked: pointedRow($.props, $.model.marked, spot) }),
		PressedKey: ($, { index }) => {
			const marked = markedAt($.props.rows, index, null);
			return $.evolve({ marked, place: marked }).emit(Events.Picked({ index }));
		},
		ReleasedPointer: ($, { still, ...spot }) => {
			const { marked } = $.model;
			const held = still && typeof marked?.stood === "number" ? whereIs($.props.rows, marked) : undefined;
			const next = held === undefined ? pointedRow($.props, marked, spot) : marked;
			const index = held ?? whereIs($.props.rows, next);
			return index === undefined ? $.evolve({ marked: next }) : $.evolve({ marked: next }).emit(Events.Picked({ index }));
		},
	},
});
