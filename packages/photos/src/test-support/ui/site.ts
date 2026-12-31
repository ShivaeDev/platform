import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Photo } from "#client/ui/Photo.ts";
import { photoPicker } from "#client/ui/photoPicker.ts";
import { takesPhoto } from "#client/ui/takesPhoto.ts";
import { Diary } from "#generated/test-support/Diary.ts";
import type { PhotoRef } from "#PhotoRef.ts";
import { usesPage } from "#test/ui/usesPage.ts";

const SiteRoute = Route.union({ Diary: Route.make("/"), Missing: Route.make("/*"), SignIn: Route.make("/sign-in"), Uses: Route.make("/uses") });
const Message = UiSchema.TaggedEnum({ Toggled: {} });

interface Entry {
	readonly photos: readonly PhotoRef[];
	readonly title: string;
}

function entryRow<M>(h: Html.H<M>, { photos, title }: Entry) {
	return h.li.key(title).children(title, ...photos.map((photo) => Photo(h, title, photo)));
}

// A diary whose entries have photos.
export function site(auth: VisitorAuth, options: ClientOptions, onConnect: (registry: AtomRegistry) => void) {
	const { api, client } = connect({ diary: Diary }, options);
	const EntryForm = form(api.diary.write, (entry, { save }) => [entry.title("Title"), entry.photoIds.draw("Photos", photoPicker), save("Save")]);
	const Writing = Html.component({ message: Message, model: Schema.Struct({ writing: Schema.Boolean }), name: "Writing" }).make({
		init: () => ({ writing: true }),
		update: ($) => $.evolve({ writing: (writing) => !writing }),
		view: (h, { writing }) =>
			h.div(
				Button(h, writing ? "Leave the form" : "Write").on("click", Message.Toggled()),
				writing && EntryForm(h, { props: { published: false, shownTo: null } }),
			),
	});
	const app = sessionApp(SiteRoute, {
		auth,
		client,
		onConnect,
		pages: {
			Diary: page("/", {
				queries: () => ({ entries: api.diary.list.query() }),
				title: "Diary",
				view: (h, { entries, title }) =>
					h.main(
						h.h1(title),
						Writing(h, {}),
						h.ul.attr("aria-label", "Entries").children(entries.map((entry) => entryRow(h, entry))),
						Button(h, "Add a photo of today", {
							runs: takesPhoto((photoId) => send(api.diary.write, { photoIds: [photoId], published: false, shownTo: null, title: "Today" })),
						}),
						Button(h, "Show a photo to all", {
							asks: { confirm: "Go on", description: "Everybody sees it.", destructive: false, title: "Show a photo?" },
							runs: takesPhoto((photoId) => send(api.diary.write, { photoIds: [photoId], published: false, shownTo: null, title: "Today" })),
						}),
					),
				who: "signedIn",
			}),
			Missing: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			SignIn: page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" }),
			Uses: usesPage,
		},
	});
	return { app, client };
}
