import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { askStage } from "#client/scenes/ask/stage.ts";
import { askWords } from "#client/scenes/ask/words.ts";
import { Add, Order } from "#client/scenes/order.ts";

const HOME = 336;
const WATERS_AT = { bell: HOME, chart: 302, live: null, login: 258, phone: 168 } as const satisfies Record<Add, number | null>;

const Events = UiSchema.TaggedEnum({ Ordered: { order: Order } });
const Message = UiSchema.TaggedEnum({
	Asked: { add: Add },
	FriendCame: {},
	Rested: {},
	Ticked: { item: Schema.Int },
	Woke: {},
	Wrote: { wish: Schema.String },
});

// Ask for something and it grows, there and then. The slip collects it, so what somebody plays with is also the real prompt.
export const Ask = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({
		at: Schema.Number,
		bought: Schema.Array(Schema.Boolean),
		hops: Schema.Int,
		pours: Schema.Boolean,
		visits: Schema.NullOr(Schema.Int),
		wakes: Schema.Boolean,
	}),
	name: "Ask",
	props: Schema.Struct({ order: Order }),
}).make({
	init: () => ({ at: HOME, bought: [true, false, false], hops: 0, pours: false, visits: null, wakes: false }),
	subscriptions: ({ model, props }) => [
		model.pours && Subscription.make("rests", model.hops, () => Stream.tick("1500 millis").pipe(Stream.drop(1), Stream.as(Message.Rested()))),
		model.wakes && Subscription.make("sleeps", Stream.tick("3500 millis").pipe(Stream.drop(1), Stream.as(Message.Woke()))),
		props.order.adds.includes("live")
			&& model.bought.includes(false)
			&& Subscription.make("friend", Stream.tick("1300 millis").pipe(Stream.as(Message.FriendCame()))),
	],
	update: {
		Asked: ($, { add }) => {
			const { adds } = $.props.order;
			const isNew = !adds.includes(add);
			const next = isNew ? [...adds, add] : adds.filter((each) => each !== add);
			const at = isNew ? WATERS_AT[add] : null;
			const walks = at === null ? {} : { at, hops: $.model.hops + 1, pours: true };
			return $.evolve({ ...walks, visits: next.includes("live") ? $.model.visits : null, wakes: isNew && next.length === Add.literals.length }).emit(
				Events.Ordered({ order: { ...$.props.order, adds: next } }),
			);
		},
		// Somebody else has the list open too. They fly to what is still missing, and at the next tick they have bought it.
		FriendCame: ($) => {
			const { bought, visits } = $.model;
			const next = [1, 2, 0].find((item) => bought[item] === false) ?? null;
			return visits !== null && bought[visits] === false ? $.evolve({ bought: bought.with(visits, true) }) : $.evolve({ visits: next });
		},
		Rested: ($) => $.evolve({ at: HOME, pours: false }),
		Ticked: ($, { item }) => $.evolve({ bought: (bought) => bought.map((each, index) => (index === item ? !each : each)) }),
		Woke: ($) => $.evolve({ wakes: false }),
		Wrote: ($, { wish }) => $.emit(Events.Ordered({ order: { ...$.props.order, wish } })),
	},
	view: (h, model) => {
		const { order } = h.props;
		return h.div
			.class("content")
			.children(
				askWords(h, { asked: (add) => Message.Asked({ add }), order, wrote: (wish) => Message.Wrote({ wish }) }),
				askStage(h, { ...model, order, ticked: (item) => Message.Ticked({ item }) }),
			);
	},
});
