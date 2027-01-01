import { Effect, Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { KeepScreenOn } from "#client/ui/KeepScreenOn.ts";
import { LightTap } from "#client/ui/LightTap.ts";
import { Vibrate } from "#client/ui/Vibrate.ts";

const Message = UiSchema.TaggedEnum({ Finished: {}, Logged: {}, Rested: {}, Started: {} });

// Marginalia's workout: the screen stays on until it is finished, each set gives a tap, and the phone buzzes once the rest is over.
export const WorkoutPage = Html.component({
	message: Message,
	model: Schema.Struct({ resting: Schema.Boolean, running: Schema.Boolean }),
	name: "Workout",
}).make({
	init: () => ({ resting: false, running: false }),
	subscriptions: ({ model }) =>
		model.resting ? [Subscription.make("rest", "", () => Stream.fromEffect(Effect.delay(Effect.succeed(Message.Rested()), "90 seconds")))] : [],
	update: {
		Finished: () => ({ resting: false, running: false }),
		Logged: ($) => $.evolve({ resting: true }).run(LightTap.make()),
		Rested: ($) => $.evolve({ resting: false }).run(Vibrate.make()),
		Started: () => ({ resting: false, running: true }),
	},
	view: (h, { running }) =>
		h.main(
			running && KeepScreenOn(h),
			h.button.on("click", Message.Started()).children("Start"),
			h.button.on("click", Message.Logged()).children("Log set"),
			h.button.on("click", Message.Finished()).children("Finish"),
		),
});
