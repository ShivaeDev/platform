import { Effect, Layer, Logger, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlHydrate, HtmlServer } from "effect/ui/html";
import { fakeMicrophone } from "@shivaedev/test-kits/ui/adapters/fakeMicrophone.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Button } from "#Button.ts";
import { Combobox } from "#Combobox.ts";
import { CopyButton } from "#CopyButton.ts";
import { Details } from "#Details.ts";
import { Dialog } from "#Dialog.ts";
import { Recording } from "#Recording.ts";
import { SortableList } from "#SortableList.ts";
import { asks, removes } from "#test/answers.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { serverVerbs } from "#test/uses/serverVerbs.ts";
import { services } from "#test/uses/services.ts";

const Message = UiSchema.TaggedEnum({ Dropped: { id: Schema.String }, Started: {} });

const ZONES = [
	["d", "Dublin"],
	["n", "New York"],
] as const;

const Served = Html.component({ message: Message, model: Schema.Array(Schema.String), name: "Served" }).make({
	init: () => [],
	update: { Dropped: ($, { id }) => $.set([...$.model, id]), Started: ($) => $.set(["started"]) },
	view: (h, said) =>
		h.main(
			["a", "b"].map((id) => h.p(Button(h, "Drop", { asks: asks(`Drop ${id}?`), onDone: Message.Dropped({ id }), runs: removes(id) }))),
			said.length === 0
				&& Dialog(h, "Welcome", { onClose: Message.Started() }, (close) => [
					Combobox(h, "Zone", ZONES, { onPick: (id) => Message.Dropped({ id }), value: "d" }),
					Button(h, "Start").on("click", close),
				]),
			SortableList(h, "Order", ["x", "y"], { id: String, name: String, onPick: (all) => Message.Dropped({ id: all.join("") }) }, (id) => [
				Details(h, "Notes")
					.open(id === "y")
					.children(h.p(id)),
				CopyButton(h, "Copy", { text: id }),
			]),
			Recording(h, () => Button(h, "Keep")),
			h.output(said.join()),
		),
});

// A page that the server drew, and that the browser takes over once a story says so, with what the server sent along.
export const servedStory = storyKit({
	*create() {
		const server = serverVerbs();
		const root = document.body.appendChild(document.createElement("div"));
		const warnings: unknown[] = [];
		const heard = Logger.layer([Logger.make(({ message }) => warnings.push(message))]);
		const { failures, html, state } = yield* HtmlServer.renderToHtml(Served, {}).pipe(Effect.provide([services, heard]));
		root.innerHTML = html;
		const sent = root.querySelector("button");
		const sentWords = root.textContent ?? "";
		const microphone = yield* fakeMicrophone;
		const page = yield* Effect.scope;
		const takesOver = Layer.buildWithScope(Layer.provide(HtmlHydrate.hydrate(Served, {}, root, state), services), page);
		return { failures, microphone, root, sent, sentWords, server, takesOver, warnings };
	},
	inspect: ({ root }) => pageState(root),
	name: "served page",
	stages: [],
	verbs: ({ failures, microphone, root, sent, sentWords, server, takesOver, warnings }, { tell }) => ({
		...personVerbs(root, tell),
		...server,
		...microphone,
		browserTakesOver: () => Effect.andThen(takesOver, painted),
		failures: () => [...failures, ...warnings],
		isWhatTheServerSent: () => root.querySelector("button") === sent,
		sentWords: () => sentWords,
	}),
});
