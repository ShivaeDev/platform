import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { notebookList } from "#test/notes/ui/notebookList.ts";

const still = { init: () => null, update: ($: { readonly model: null }) => $.model };

export const AccountPage = Html.component({ message: Schema.Never, model: Schema.Null, name: "AccountPage", reads: { session: Session } }).make({
	...still,
	view: (h) => h.main(h.h1("Your account"), h.output.attr("aria-label", "Signed in as").children(h.reads.session.user.name)),
});

export function notebooksPage({ notes }: NotesApi) {
	return queryView({
		name: "NotebooksPage",
		queries: () => ({ mine: notes.list.query() }),
		title: "Your notebooks",
		view: (h, { mine }) => h.main(h.h1("Your notebooks"), notebookList(h, mine)),
	});
}

export function helpPage({ notes }: NotesApi) {
	return Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "HelpPage",
		reads: { mine: { provider: live(notes.list), select: () => undefined } },
	}).make({
		...still,
		view: (h) =>
			h.main(
				h.h1("How it works"),
				h.p(
					Option.match(AsyncResult.value(h.reads.mine), {
						onNone: () => "Sign in to see your notes.",
						onSome: ({ length }) => `You have ${length} notes.`,
					}),
				),
			),
	});
}

export function everythingPage({ notes }: NotesApi) {
	const Total = queryView({
		name: "Total",
		queries: () => ({ all: notes.everything.query() }),
		view: (_, { all }) => `${all.length} notes`,
	});
	return queryView({
		name: "EverythingPage",
		queries: () => ({ all: notes.everything.query() }),
		title: "Everybody's notes",
		view: (h, { all }) =>
			h.main(
				h.h1("Everybody's notes"),
				h.ul.attr("aria-label", "Notes").children(...all.map(({ id, title }) => h.li.key(`${id}`).children(h.span(title)))),
				h.section.attr("aria-label", "Total").children(Total(h, {})),
			),
	});
}
