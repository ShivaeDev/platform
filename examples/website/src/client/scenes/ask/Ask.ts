import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { messageAfter } from "#client/messageAfter.ts";
import { AppOrder, Feature } from "#client/scenes/AppOrder.ts";
import { askStage } from "#client/scenes/ask/stage.ts";
import { askWords } from "#client/scenes/ask/words.ts";

// Where the drawn agent stands, in units of the drawing's viewBox. It waters the plant that grows for a feature. "live", an app that updates live for
// everyone who uses it, has no plant: a drawn friend comes instead and ticks off the shopping list in the drawing, one item after another.
const AGENT_HOME_X = 336;
const WATERING_X = { bell: AGENT_HOME_X, chart: 302, live: null, login: 258, phone: 168 } as const satisfies Record<Feature, number | null>;
const WATERING_TIME = "1500 millis";
const VISITOR_AWAKE_TIME = "3500 millis";
const FRIEND_STEP_TIME = "1300 millis";
const FRIEND_BUYING_ORDER = [1, 2, 0];
const ITEMS_BOUGHT_AT_START = [true, false, false];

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
		agentX: Schema.Number,
		isDrawnVisitorAwake: Schema.Boolean,
		isItemBought: Schema.Array(Schema.Boolean),
		isWatering: Schema.Boolean,
		itemAtFriend: Schema.NullOr(Schema.Int),
		wateringCount: Schema.Int,
	}),
	name: "Ask",
	props: Schema.Struct({ order: AppOrder }),
}).make({
	init: () => ({
		agentX: AGENT_HOME_X,
		isDrawnVisitorAwake: false,
		isItemBought: ITEMS_BOUGHT_AT_START,
		isWatering: false,
		itemAtFriend: null,
		wateringCount: 0,
	}),
	subscriptions: ({ model, props }) => [
		model.isWatering && Subscription.make("watering", model.wateringCount, () => messageAfter(WATERING_TIME, Message.WateringEnded())),
		model.isDrawnVisitorAwake && Subscription.make("awake", messageAfter(VISITOR_AWAKE_TIME, Message.DrawnVisitorFellAsleep())),
		props.order.features.includes("live")
			&& model.isItemBought.includes(false)
			&& Subscription.make("friend", Stream.tick(FRIEND_STEP_TIME).pipe(Stream.as(Message.FriendStepDue()))),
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
			const watering = wateringX === null ? {} : { agentX: wateringX, isWatering: true, wateringCount: $.model.wateringCount + 1 };
			return $.evolve({
				...watering,
				isDrawnVisitorAwake: isNew && features.length === Feature.literals.length,
				itemAtFriend: features.includes("live") ? $.model.itemAtFriend : null,
			}).emit(Events.AppOrdered({ order: { ...order, features } }));
		},
		PressedShoppingItem: ($, { item }) => $.evolve({ isItemBought: (isItemBought) => isItemBought.with(item, isItemBought[item] !== true) }),
		TypedWish: ($, { wish }) => $.emit(Events.AppOrdered({ order: { ...$.props.order, wish } })),
		WateringEnded: ($) => $.evolve({ agentX: AGENT_HOME_X, isWatering: false }),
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
