import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { contractOf } from "@shivaedev/client/ui/runningApp.ts";
import { lastPage, lastSteps } from "@shivaedev/contract/lastSteps.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { FeedbackText, Sent } from "#feedbackEntry.ts";
import { Feedback } from "#generated/Feedback.ts";

function whatGoesAlong() {
	const steps = lastSteps();
	const path = lastPage();
	return { path, steps: steps.at(-1) === path ? steps.slice(0, -1) : steps };
}

const sendFeedback = {
	name: "Feedback.write",
	payload: Schema.Struct({ crash: Sent.crash, text: FeedbackText.fields.text }),
	run: Effect.fnUntraced(function* (input: { readonly crash?: string; readonly text: string }) {
		yield* (yield* contractOf(Feedback)).send.run({ ...whatGoesAlong(), ...input });
	}),
};

const ALONG = [
	["From", "Your name and email address"],
	["Page", "The one you are on"],
	["Before", "Your last steps in the app, without what you typed"],
	["App", "The version that runs now"],
] as const;

const CRASH = ["Error", "Which one broke this page"] as const;

function writes(label: string, along: readonly (readonly [string, string])[] = ALONG) {
	return form(sendFeedback, (feedback, { h, save }) => [
		feedback.text(label),
		h.dl
			.class("kit-hint grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 wrap-anywhere")
			.attr("aria-label", "Sent along")
			.children(along.flatMap(([name, words]) => [h.dt(name), h.dd(words)])),
		save("Send"),
	]);
}

const Asks = writes("What works, what gets in the way, what is missing?");
const AsksAboutCrash = writes("What did you do just before this?", [...ALONG, CRASH]);

const Message = UiSchema.TaggedEnum({ Sent: {} });

export const FeedbackForm = Html.component({
	message: Message,
	model: Schema.Struct({ sent: Schema.Boolean }),
	name: "FeedbackForm",
	props: Schema.Struct({ crash: Schema.optionalKey(Schema.String) }),
}).make({
	init: () => ({ sent: false }),
	update: { Sent: ($) => $.set({ sent: true }) },
	view: (h, { sent }) => {
		const Form = h.props.crash === undefined ? Asks : AsksAboutCrash;
		// A screen reader only tells what comes into a status that was there before.
		return h.div(
			h.div.attr("role", "status").children(sent && h.p("Thank you. Your words have arrived.")),
			!sent && Form(h, { onEmit: { Saved: () => Message.Sent() }, props: h.props }),
		);
	},
});
