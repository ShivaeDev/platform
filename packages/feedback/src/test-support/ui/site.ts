import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { adminContracts } from "@shivaedev/admin/adminContracts.ts";
import { adminRoutes } from "@shivaedev/admin/adminRoutes.ts";
import { ErrorList } from "@shivaedev/admin/client/ui/ErrorList.ts";
import { withAdmin } from "@shivaedev/admin/client/ui/withAdmin.ts";
import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Failure } from "@shivaedev/kit/Failure.ts";
import { AboutError } from "#client/ui/admin/AboutError.ts";
import { FeedbackInbox } from "#client/ui/admin/FeedbackInbox.ts";
import { feedbackPart } from "#client/ui/feedbackPart.ts";
import { SendFeedback } from "#client/ui/SendFeedback.ts";
import { Feedback } from "#generated/Feedback.ts";
import { Inbox } from "#generated/Inbox.ts";
import { Notes } from "#generated/test-support/Notes.ts";

const Starred = UiSchema.TaggedEnum({ Starred: {} });

const Stars = Html.component({ message: Starred, model: Schema.Struct({ stars: Schema.Int }), name: "Stars" }).make({
	init: () => ({ stars: 0 }),
	update: ($) => $.evolve({ stars: (stars) => stars + 1 }),
	view: (h, { stars }) => h.div(h.button.attr("type", "button").on("click", Starred.Starred()).children("Star"), h.p(`${stars} stars`)),
});

const SiteRoute = Route.union({
	...adminRoutes,
	AdminFeedbackPage: Route.make("/admin/feedback"),
	Archived: Route.make("/archive/:noteId", { params: { noteId: Schema.String } }),
	Home: Route.make("/"),
	Missing: Route.make("/*"),
	Note: Route.make("/notes/:noteId", { params: { noteId: Schema.String } }),
	SignIn: Route.make("/sign-in"),
	Torn: Route.make("/torn/:noteId", { params: { noteId: Schema.String } }),
});

// An app that asks for feedback in all the ways there are.
export function site(auth: VisitorAuth, options: ClientOptions, onConnect: (registry: AtomRegistry) => void) {
	const { api, client } = connect({ ...adminContracts, feedback: Feedback, inbox: Inbox, notes: Notes }, options);
	const own = {
		AdminErrorsPage: page("/admin/errors", { title: "Errors", view: (h) => ErrorList(h, { beside: AboutError }), who: ReadErrors }),
		AdminFeedbackPage: page("/admin/feedback", { title: "Feedback", view: (h) => FeedbackInbox(h), who: ReadErrors }),
		Archived: page("/archive/:noteId", {
			queries: ({ params }) => ({ note: api.notes.archived.query({ note: params.noteId }) }),
			title: "Archive",
			view: (h, { note }) => h.main(h.h1(note.title)),
			who: "signedIn",
		}),
		Home: page("/", { title: "Home", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
		Missing: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
		Note: page("/notes/:noteId", {
			title: "A note",
			view: (h, { title }) =>
				h.main(
					h.h1(title),
					Button(h, "Rename", { runs: send(api.notes.rename, { title: "Divorce" }) }),
					Stars(h, {}),
					h.button.attr("type", "button").children("Print"),
					SendFeedback(h, Button(h, "Send feedback", {})),
				),
			who: "signedIn",
		}),
		SignIn: page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" }),
		Torn: page("/torn/:noteId", {
			title: "Torn",
			view: (): never => {
				throw new Error("the page is torn");
			},
			who: "signedIn",
		}),
	};
	const app = sessionApp(SiteRoute, {
		auth,
		client,
		failure: (h, failed) => Failure(h, failed.message, failed),
		onConnect,
		pages: withAdmin(own),
		parts: [feedbackPart],
	});
	return { app, client };
}
