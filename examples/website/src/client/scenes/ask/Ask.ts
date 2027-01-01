import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { messageAfter } from "#client/messageAfter.ts";
import { AppOrder, Feature } from "#client/scenes/AppOrder.ts";
import { askStage } from "#client/scenes/ask/stage.ts";
import { askWords } from "#client/scenes/ask/words.ts";

// Where the drawn agent stands while it waters the plant of a feature, in units of the drawing's viewBox. "live", an app that updates live for everyone
// who uses it, has no plant: a drawn friend comes instead and ticks off the shopping list in the drawing, one item after another.
const WATERING_X: Record<Feature, number | null> = { bell: 336, chart: 302, live: null, login: 258, phone: 168 };
const FRIEND_BUYING_ORDER = [1, 2, 0];

const Events = UiSchema.TaggedEnum({ AppOrdered: { order: AppOrder } });
const Message = UiSchema.TaggedEnum({
	DrawnVisitorFellAsleep: {},
	FriendStepDue: {},
	PressedFeature: { feature: Feature },
	PressedShoppingItem: { item: Schema.Int },
	TypedWish: { wish: Schema.String },
	WateringEnded: {},
});

// The first scene. A visitor describes an app, and each feature they add grows at once as a plant in the drawing. The same choices make the prompt
// that they copy for their agent. The page keeps them as `order`, because later scenes show them too. The model holds what changes in the drawing:
// the agent, the friend, the shopping list, and the visitor as a sleeping figure that wakes for a moment once every feature is added.
export const Ask = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({
		isDrawnVisitorAwake: Schema.Boolean,
		isItemBought: Schema.Array(Schema.Boolean),
		itemAtFriend: Schema.NullOr(Schema.Int),
		wateringCount: Schema.Int,
		wateringX: Schema.NullOr(Schema.Number),
	}),
	name: "Ask",
	props: Schema.Struct({ order: AppOrder }),
}).make({
	init: () => ({
		isDrawnVisitorAwake: false,
		isItemBought: [true, false, false],
		itemAtFriend: null,
		wateringCount: 0,
		wateringX: null,
	}),
	subscriptions: ({ model, props }) => [
		model.wateringX !== null && Subscription.make("watering", model.wateringCount, () => messageAfter("1500 millis", Message.WateringEnded())),
		model.isDrawnVisitorAwake && Subscription.make("awake", messageAfter("3500 millis", Message.DrawnVisitorFellAsleep())),
		props.order.features.includes("live")
			&& model.isItemBought.includes(false)
			&& Subscription.make("friend", Stream.tick("1300 millis").pipe(Stream.as(Message.FriendStepDue()))),
	],
	update: {
		DrawnVisitorFellAsleep: ($) => $.evolve({ isDrawnVisitorAwake: false }),
		FriendStepDue: ($) => {
			const { itemAtFriend, isItemBought } = $.model;
			const isAtMissingItem = itemAtFriend !== null && isItemBought[itemAtFriend] === false;
			return isAtMissingItem
				? $.evolve({ isItemBought: isItemBought.with(itemAtFriend, true) })
				: $.evolve({ itemAtFriend: FRIEND_BUYING_ORDER.find((item) => isItemBought[item] === false) ?? null });
		},
		PressedFeature: ($, { feature }) => {
			const { order } = $.props;
			const isNew = !order.features.includes(feature);
			const features = isNew ? [...order.features, feature] : order.features.filter((added) => added !== feature);
			const wateringX = isNew ? WATERING_X[feature] : null;
			return $.evolve({
				...(wateringX !== null && { wateringCount: $.model.wateringCount + 1, wateringX }),
				isDrawnVisitorAwake: features.length === Feature.literals.length,
				itemAtFriend: features.includes("live") ? $.model.itemAtFriend : null,
			}).emit(Events.AppOrdered({ order: { ...order, features } }));
		},
		PressedShoppingItem: ($, { item }) => $.evolve({ isItemBought: (isItemBought) => isItemBought.with(item, isItemBought[item] !== true) }),
		TypedWish: ($, { wish }) => $.emit(Events.AppOrdered({ order: { ...$.props.order, wish } })),
		WateringEnded: ($) => $.evolve({ wateringX: null }),
	},
	view: (h, model) => {
		const { order } = h.props;
		return h.div
			.class("scene-content")
			.children(
				askWords(h, { onPressFeature: (feature) => Message.PressedFeature({ feature }), onTypeWish: (wish) => Message.TypedWish({ wish }), order }),
				askStage(h, { ...model, onPressShoppingItem: (item) => Message.PressedShoppingItem({ item }), order }),
			);
	},
});
