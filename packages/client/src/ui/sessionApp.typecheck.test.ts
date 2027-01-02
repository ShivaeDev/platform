import { Context, Effect, type Layer, Schema } from "effect";
import { Command, Route, type Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { makeAuth } from "#adapters/makeAuth.ts";
import { connect } from "#ui/connect.ts";
import { page } from "#ui/page.ts";
import { sessionApp } from "#ui/sessionApp.ts";

const AppRoute = Route.union({
	List: Route.make("/"),
	Missing: Route.make("/*"),
	Note: Route.make("/notes/:noteId", { params: { noteId: Schema.NumberFromString } }),
});
const auth = makeAuth();
const { client } = connect({});
const Missing = page("/*", { title: "Nothing here", view: (h) => h.h1("There is no page here"), who: "anybody" });
const List = page("/", { title: "Your notes", view: (h) => h.h1("Your notes"), who: "anybody" });
const Note = page("/notes/:noteId", {
	params: { noteId: Schema.NumberFromString },
	title: "Note",
	view: (h, { params }) => h.h1(params.noteId.toFixed(0)),
	who: "anybody",
});
const container = document.body;

const whole = sessionApp(AppRoute, { auth, client, pages: { List, Missing, Note } });
expectTypeOf(whole.mountIn(container)).toEqualTypeOf<Layer.Layer<never, never, Router.Services>>();

// A mistake in a page is told there, and not once more by everything that opens the app.
const Mistaken = page("/", {
	title: "Your notes",
	// @ts-expect-error The word is misspelt.
	view: (h) => h.main.children(h.h1("Your notes"), Note.gone),
	who: "anybody",
});
const mistaken = sessionApp(AppRoute, { auth, client, pages: { List: Mistaken, Missing, Note } });
export const stillOpens: Layer.Layer<never, never, Router.Services> = mistaken.mountIn(container);

export const withoutNote = sessionApp(AppRoute, {
	auth,
	client,
	// @ts-expect-error The route for a note has no page.
	pages: { List, Missing },
});

class Printer extends Context.Service<Printer, { readonly print: Effect.Effect<void> }>()("@shivaedev/client/Printer") {}
const Message = UiSchema.TaggedEnum({ Printed: {} });
class Print extends Command.Service<Print>()("Print", { success: Message }) {
	static readonly layer = this.toLayer(
		Effect.map(
			Printer,
			({ print }) =>
				() =>
					Effect.as(print, Message.Printed()),
		),
	);
}
const PrintPage = Html.component({ message: Message, model: Schema.Null, name: "PrintPage" }).make({
	init: ($) => $.set(null).run(Print.make()),
	update: ($) => $.model,
	view: (h) => h.h1("Printing"),
});
const printing = sessionApp(AppRoute, {
	auth,
	client,
	pages: { List: page("/", { title: "Printing", view: (h) => PrintPage(h, {}), who: "anybody" }), Missing, Note },
});
// @ts-expect-error Nobody provides Print, which the page runs.
export const withoutPrint: Layer.Layer<never, never, Router.Services> = printing.mountIn(container);
