import { Effect, Queue, Schema, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Subscription, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { tell } from "@shivaedev/client/ui/tell.ts";
import type { asksInDialog } from "#client/ui/asking.ts";
import { loadAsking } from "#client/ui/loadAsking.ts";
import { watchPresses } from "#client/watchPresses.ts";

const opened = Atom.make<{ readonly asksInDialog: typeof asksInDialog } | null>(null);
const Opened = UiAtom.share(opened, { name: "FeedbackOffer" });

const Message = UiSchema.TaggedEnum({ Closed: {}, Frustrated: {} });

const frustrations = Stream.callback<typeof Message.Type>((queue) =>
	Effect.acquireRelease(
		Effect.sync(() => watchPresses(() => Queue.offerUnsafe(queue, Message.Frustrated()))),
		(stop) => Effect.sync(stop),
	),
);

const opens = Effect.flatMap(AtomRegistry, (registry) => Effect.map(loadAsking, (asking) => registry.set(opened, asking)));
const offer = { action: { label: "Tell us", runs: send(() => opens) }, message: "Is something not working?" };

// Asks once whether something is broken when somebody presses the same thing again and again and nothing happens.
export const FeedbackWatch = Html.component({
	message: Message,
	model: Schema.Struct({ offered: Schema.Boolean }),
	name: "FeedbackWatch",
	reads: { opened: Opened },
}).make({
	init: () => ({ offered: false }),
	subscriptions: ({ model }) => [!model.offered && Subscription.make("frustration", [], () => frustrations)],
	update: {
		Closed: ($) => $.run(Opened.set(null)),
		Frustrated: ($) => $.set({ offered: true }).run(tell("feedback", offer)),
	},
	view: (h) => h.div.style({ display: "contents" }).children(h.reads.opened?.asksInDialog(h, Message.Closed())),
});
