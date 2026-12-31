import { Schema } from "effect";
import { Command, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { textField } from "#test/notes/ui/textField.ts";

const FindRoute = NotesRoute.subset(["Find"]);
const Message = UiSchema.TaggedEnum({ Moved: {}, PickedMilk: {}, Typed: { value: Schema.String } });

function found({ notes }: NotesApi) {
	return queryView({
		name: "Found",
		queries: ({ text }: { readonly text: string }) => ({ found: notes.find.query({ text }) }),
		view: (h, { found: titles }) =>
			h.ul.attr("aria-label", "Notes").children(...titles.map(({ id, title }) => h.li.key(`${id}`).children(h.span(title)))),
	});
}

export function findPage(api: NotesApi) {
	const Found = found(api);
	const Find = Html.component({
		message: Message,
		model: Schema.Struct({ text: Schema.String }),
		name: "Find",
		props: Schema.Struct({ route: FindRoute }),
	}).make({
		init: ($) => ({ text: $.props.route.search.text ?? "" }),
		onPropsChange: () => Message.Moved(),
		update: {
			Moved: ($) => ({ text: $.props.route.search.text ?? "" }),
			PickedMilk: ($) => $.run(Router.patchSearch(NotesRoute, $.props.route, { text: "milk" }).pipe(Command.asNoop)),
			Typed: (_, { value }) => ({ text: value }),
		},
		view: (h, { text }) =>
			h.main(
				h.h1("Find a note"),
				textField(h, { id: h.id("text"), label: "Find", onInput: (value) => Message.Typed({ value }), value: text }),
				h.a
					.attr("href", NotesRoute.Find.href({ search: { text: "milk" } }))
					.on("click", Message.PickedMilk(), { preventDefault: true })
					.children("Milk"),
				Found(h, { props: { text } }),
			),
	});
	return page("/find", {
		search: { text: Schema.optional(Schema.String) },
		title: "Find a note",
		view: (h, { search }) => Find(h, { props: { route: NotesRoute.Find({ search }) } }),
		who: "signedIn",
	});
}
