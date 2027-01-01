import { Effect, Schema, Stream } from "effect";
import { Subscription, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { idsShown } from "#naming/idsShown.ts";
import { nameOf } from "#naming/nameOf.ts";
import { type Contents, listOf } from "#opening/listOf.ts";
import { plainButton } from "#plainButton.ts";
import type { Recorded } from "#Recorded.ts";
import { Loudness } from "#recording/Loudness.ts";
import { MicrophoneFailed } from "#recording/MicrophoneFailed.ts";
import { Microphone, openMicrophone } from "#recording/microphone.ts";

const Opened = Schema.instanceOf(Microphone);
const Failed = Schema.instanceOf(MicrophoneFailed);
const Message = UiSchema.TaggedEnum({ AskedAgain: {}, Failed: { failed: Failed }, Opened: { microphone: Opened } });

// Each has a microphone of its own, and the ids in what it sends are its name. So two on one page never send what the other one heard, and one
// that goes does not take its neighbor along.
const opens = Stream.unwrap(
	Effect.map(openMicrophone, (microphone) => Stream.concat(Stream.succeed(Message.Opened({ microphone })), Stream.never)),
).pipe(Stream.catch((failed) => Stream.succeed(Message.Failed({ failed }))));

const Listens = Html.component({
	message: Message,
	model: Schema.Struct({ failed: Schema.UndefinedOr(Failed), microphone: Schema.UndefinedOr(Opened), tries: Schema.Number }),
	name: "Recording",
	restore: false,
}).make({
	init: () => ({ failed: undefined, microphone: undefined, tries: 0 }),
	parts: (p, { failed, microphone }) => ({ again: p.part("button", (button) => button.on("click", Message.AskedAgain())), failed, microphone }),
	subscriptions: ({ model }) => [Subscription.make("microphone", model.tries, () => opens)],
	update: {
		AskedAgain: ($) => $.evolve({ failed: undefined, tries: $.model.tries + 1 }),
		Failed: ($, { failed }) => $.evolve({ failed }),
		Opened: ($, { microphone }) => $.evolve({ microphone }),
	},
});

// Listens for as long as it is on the page, and shows that it hears somebody. What sends it stands below: `recorded` stops the microphone and gives
// what was said, and gives the same again for another try. What leaves the page unsent is gone, so a tap beside its dialog does not close that.
export function Recording<M, const C extends Contents<M>>(
	h: Html.H<M>,
	draw: (recorded: Effect.Effect<Recorded>) => C,
): View.Element<M, View.Requirements<C>> {
	const listens = Listens(h, {
		view: ({ again, failed, microphone }) => {
			const box = h.div.class("kit-recording");
			if (microphone !== undefined) {
				return box.children(
					Loudness(h, { props: { microphone } }),
					h.div.class("kit-recording-ends").children(...listOf<M, C>(draw(microphone.recorded))),
				);
			}
			return failed === undefined
				? box.children(h.p.class("kit-hint").attr("role", "status").children("Allow the microphone…"))
				: box.children(h.p.class("kit-error").attr("role", "alert").children(failed.message), again(plainButton(h)).children("Try again"));
		},
	});
	const about = idsShown(() => draw(Effect.never))();
	return standsAs(h, listens, nameOf(h, { about, kind: "recording", said: "", words: "" }));
}
