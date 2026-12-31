import { Schema } from "effect";
import { Atom } from "effect/reactivity";
import { Command, Route, Router, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { Chat } from "#Chat.ts";
import { Composer } from "#Composer.ts";
import { fillDraft } from "#fillDraft.ts";

export interface Line {
	readonly from: "Ben" | "Dana" | "me";
	readonly id: string;
	readonly text: string;
	readonly to: string;
}

export const linesAtom = Atom.keepAlive(Atom.make<readonly Line[]>([]));
const Lines = UiAtom.share(linesAtom, { name: "Lines" });

export const Place = Route.union({ Ben: Route.make("/ben"), Dana: Route.make("/"), Lines: Route.make("/lines") });

export class Post extends Command.Service<Post>()("Post", {
	args: { id: Schema.String, photos: Schema.Int, text: Schema.String, to: Schema.String },
	error: Schema.Struct({ message: Schema.String }),
	success: Schema.Null,
}) {}

const Message = UiSchema.TaggedEnum({
	Heard: {},
	Photographed: {},
	Sent: { photos: Schema.Int },
	Shared: {},
	Told: {},
	Went: { place: Place },
});

// Somebody writes with Dana and with Ben, or a line to each of them on one page. The photos stay with the page and go along with a message.
export const DanaPage = Html.component({
	message: Message,
	model: Schema.Struct({ photos: Schema.Int, place: Place }),
	name: "DanaPage",
	reads: { lines: Lines },
}).make({
	init: () => ({ photos: 0, place: Place.Dana() }),
	subscriptions: ({ model }) => [Router.subscription(Place, model.place, (place) => Message.Went({ place }))],
	update: {
		Heard: ($) => $.run(fillDraft($.model.place._tag, "and tea")),
		Photographed: ($) => $.evolve({ photos: $.model.photos + 1 }),
		Sent: ($, { photos }) => $.evolve({ photos: $.model.photos - photos }),
		Shared: ($) => $.run(fillDraft("Ben", "a recipe from another app")),
		Told: ($) => $.run(fillDraft("Dana", "The usual", { sends: true })),
		Went: ($, { place }) => $.evolve({ place }),
	},
	view: (h, { photos, place }) => {
		const to = place._tag;
		function lineTo(name: string) {
			return Composer(h, `Line to ${name}`, { key: `line ${name}`, runs: (message) => Post.make({ ...message, photos: 0, to: name }) });
		}
		return h.main(
			Button(h, "Speak").on("click", Message.Heard()),
			Button(h, "Share").on("click", Message.Shared()),
			Button(h, "The usual").on("click", Message.Told()),
			Dialog(h, "Tell", { button: Button(h, "Tell"), description: "Yesterday" }, (close) =>
				Composer(h, "What you ate", { key: "tell", onDone: close, runs: (message) => Post.make({ ...message, photos: 0, to: "me" }) }),
			),
			to === "Lines"
				? [lineTo("Dana"), lineTo("Ben")]
				: Chat(
						h,
						to,
						h.reads.lines.filter((line) => line.to === to),
						{
							above: photos > 0 && `Photos: ${photos}`,
							beside: Button(h, "Add a photo").on("click", Message.Photographed()),
							empty: "Say hello",
							key: to,
							mine: ({ from }) => from === "me",
							onDone: Message.Sent({ photos }),
							runs: (message) => Post.make({ ...message, photos, to }),
							suggests: ["And lunch?"],
							withoutText: photos > 0,
						},
						({ text }) => text || "A photo",
					),
		);
	},
});
