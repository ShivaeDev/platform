import { Context, Effect, type Layer, Schema } from "effect";
import { Command, Route, type Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { makeAuth } from "#adapters/makeAuth.ts";
import { connect } from "#ui/connect.ts";
import { anybody, signedIn } from "#ui/pages.ts";
import { sessionApp } from "#ui/sessionApp.ts";

const AppRoute = Route.union({
	List: Route.make("/"),
	Missing: Route.make("/*"),
	Note: Route.make("/notes/:noteId", { params: { noteId: Schema.NumberFromString } }),
});
const auth = makeAuth();
const { client } = connect({});
const missing = anybody((h) => h.h1("There is no page here"));
const container = document.body;

const whole = sessionApp(AppRoute, {
	auth,
	client,
	pages: { List: signedIn((h) => h.h1("Your notes")), Missing: missing, Note: signedIn((h, { params }) => h.h1(params.noteId.toFixed(0))) },
});
expectTypeOf(whole.mountIn(container)).toEqualTypeOf<Layer.Layer<never, never, Router.Services>>();

export const withoutNote = sessionApp(AppRoute, {
	auth,
	client,
	// @ts-expect-error The route for a note has no page.
	pages: { List: signedIn((h) => h.h1("Your notes")), Missing: missing },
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
	pages: { List: signedIn((h) => PrintPage(h, {})), Missing: missing, Note: missing },
});
// @ts-expect-error Nobody provides Print, which the page runs.
export const withoutPrint: Layer.Layer<never, never, Router.Services> = printing.mountIn(container);
