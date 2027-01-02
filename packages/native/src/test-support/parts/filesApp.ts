import { Effect, Schema } from "effect";
import { Command, Component, Route, UiSchema } from "effect/ui";
import { Html, HtmlFiles } from "effect/ui/html";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { InstalledApp } from "#client/startNative.ts";

const FilesRoute = Route.union({ Home: Route.make("/"), Missing: Route.make("/*") });
const Save = Command.make("SaveNotes", {}, () =>
	Effect.as(HtmlFiles.download(new File(["Buy milk"], "notes.csv", { type: "text/csv" })), Component.noop),
);
const SaveNotes = Html.component({ message: UiSchema.TaggedEnum({ Pressed: {} }), model: Schema.Null, name: "SaveNotes" }).make({
	init: () => null,
	update: ($) => $.run(Save.make()),
	view: (h) => h.button.on("click", { _tag: "Pressed" }).children("Save notes"),
});

// An app that hands out a file and knows nothing of phones.
export function filesApp({ credential }: InstalledApp) {
	const { client } = connect({});
	return openApp(
		sessionApp(FilesRoute, {
			auth: makeAuth({ credential }),
			client,
			pages: {
				Home: page("/", { title: "Notes", view: (h) => SaveNotes(h, {}), who: "anybody" }),
				Missing: page("/*", { title: "Nothing here", view: (h, { title }) => h.h1(title), who: "anybody" }),
			},
		}),
	);
}
