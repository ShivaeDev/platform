import { Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
	Followed: { across: Schema.Number, down: Schema.Number, pressed: Schema.Boolean },
	Left: {},
	Reached: {},
	Stepped: { index: Schema.Int },
	Toggled: { name: Schema.String },
});
const Events = UiSchema.TaggedEnum({ Picked: { index: Schema.Int } });

const FollowPointer = Mount.makeStream("FollowPointer", {}, (node: HTMLElement) => {
	function follow({ clientX, clientY, type }: PointerEvent) {
		const box = node.getBoundingClientRect();
		return Message.Followed({ across: (clientX - box.left) / box.width, down: (clientY - box.top) / box.height, pressed: type === "pointerdown" });
	}
	function pointer(type: "pointerdown" | "pointerleave" | "pointermove") {
		return Stream.fromEventListener<PointerEvent>(node, type);
	}
	const followed = Stream.merge(pointer("pointermove"), pointer("pointerdown")).pipe(Stream.map(follow));
	// A lifted finger leaves too, and the person still reads what it brought up.
	const left = pointer("pointerleave").pipe(
		Stream.filter(({ pointerType }) => pointerType !== "touch"),
		Stream.map(() => Message.Left()),
	);
	return Stream.merge(followed, left);
});

function nearest(stops: readonly number[], at: number) {
	let found = 0;
	for (const [index, stop] of stops.entries()) {
		if (Math.abs(stop - at) < Math.abs((stops[found] ?? 0) - at)) {
			found = index;
		}
	}
	return found;
}

const MOVES: Readonly<Record<string, (index: number, last: number) => number>> = {
	ArrowDown: (index) => index + 1,
	ArrowLeft: (index) => index - 1,
	ArrowRight: (index) => index + 1,
	ArrowUp: (index) => index - 1,
	End: (_, last) => last,
	Home: () => 0,
};

function onKey(key: string, active: number | undefined, last: number) {
	if (key === "Escape") {
		return active === undefined ? undefined : Message.Left();
	}
	const index = MOVES[key]?.(active ?? last, last);
	return index === undefined ? undefined : Message.Stepped({ index: Math.min(Math.max(index, 0), last) });
}

export const ChartBehavior = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({ active: Schema.NullOr(Schema.Int), hidden: Schema.Array(Schema.String) }),
	name: "Chart",
	props: Schema.Struct({ sideways: Schema.Boolean, stops: Schema.Array(Schema.Number) }),
	restore: false,
}).make({
	init: () => ({ active: null, hidden: [] }),
	parts: (p, model) => {
		const last = p.props.stops.length - 1;
		const active = model.active === null || last < 0 ? undefined : Math.min(model.active, last);
		return {
			active,
			box: p.part("div", (box) => (last < 0 ? box : box.onMount(FollowPointer()))),
			hidden: model.hidden,
			plot: p.part("div", (plot, words: (index: number) => string) => {
				const index = active ?? last;
				const slider = plot.attrs({
					"aria-valuemax": `${last + 1}`,
					"aria-valuemin": "1",
					"aria-valuenow": `${index + 1}`,
					"aria-valuetext": words(index),
					role: "slider",
					tabindex: "0",
				});
				return last < 0
					? plot
					: slider
							.on("focus", ({ focusVisible }) => (focusVisible ? Message.Reached() : undefined))
							.on("keydown", ({ key }) => onKey(key, active, last), { preventDefault: true });
			}),
			root: p.part("div", (root) => root.on("focusout", ({ within }) => (within ? undefined : Message.Left()))),
			toggle: p.part("button", (button, name: string) => button.on("click", Message.Toggled({ name }))),
		};
	},
	update: {
		Followed: ($, { across, down, pressed }) => {
			const active = nearest($.props.stops, $.props.sideways ? down : across);
			const next = $.evolve({ active });
			return pressed ? next.emit(Events.Picked({ index: active })) : next;
		},
		Left: ($) => $.evolve({ active: null }),
		Reached: ($) => $.evolve({ active: $.model.active ?? $.props.stops.length - 1 }),
		Stepped: ($, { index }) => $.evolve({ active: index }).emit(Events.Picked({ index })),
		Toggled: ($, { name }) =>
			$.evolve({ hidden: $.model.hidden.includes(name) ? $.model.hidden.filter((each) => each !== name) : [...$.model.hidden, name] }),
	},
});
