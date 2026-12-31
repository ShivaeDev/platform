import type { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Connected } from "@shivaedev/client/ui/connect.ts";
import { allowed, anybody, signedIn, signedOut } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import type { Notes } from "#test/notes/Notes.ts";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { editPage } from "#test/notes/ui/editPage.ts";
import { listPage } from "#test/notes/ui/listPage.ts";
import { menu } from "#test/notes/ui/menu.ts";
import { noticeCard } from "#test/notes/ui/noticeCard.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { signInPage } from "#test/notes/ui/signInPage.ts";
import { AccountPage, everythingPage, helpPage } from "#test/notes/ui/smallPages.ts";

interface NotesAppOptions extends Connected<{ readonly notes: typeof Notes }> {
	readonly auth: BrowserAuth;
	readonly device: Layer.Layer<never>;
	readonly onConnect: (registry: AtomRegistry.AtomRegistry) => void;
	readonly parts: AppParts;
}

export function notesApp({ api, auth, client, device, onConnect, parts }: NotesAppOptions) {
	const EverythingPage = everythingPage(api);
	const HelpPage = helpPage(api);
	const ListPage = listPage(api);
	const Menu = menu(api, client, parts);
	const NotePage = editPage(api);
	const SignInPage = signInPage(auth);
	return sessionApp(NotesRoute, {
		auth: { actions: auth, session: auth.session },
		client,
		device,
		failure: (h, { retry, retrying }) => {
			breaks(parts, "failure screen");
			return h.main(
				h.p
					.attr("role", "alert")
					.children(
						"Something went wrong. Try again. Your notes are safe. ",
						h.button.attr("type", "button").disabled(retrying).on("click", retry).children("Retry"),
					),
			);
		},
		notices: {
			view: noticeCard,
			words: ({ kind, message }) => (kind === "unexpected" ? `${message} Your notes are safe.` : message),
		},
		onConnect,
		...(parts.own.has("failure screen")
			? {
					opening: (h, { failed }) =>
						failed ? h.main(h.h1("The app is having a bad day")) : h.p.attr("role", "status").children("Checking your session…"),
				}
			: {}),
		pages: {
			Account: signedIn((h) => AccountPage(h, {})),
			Everything: allowed(ReadEverything, (h) => EverythingPage(h, {})),
			Help: anybody((h) => HelpPage(h, {})),
			List: signedIn((h) => ListPage(h, {})),
			Missing: anybody((h) => h.h1("There is no page here")),
			Note: signedIn((h, { params }) => NotePage(h, { props: params })),
			Notebooks: signedIn((h) => h.main(h.h1("Notebooks"))),
			SignIn: signedOut((h) => SignInPage(h, { props: { heading: "Sign in", signsUp: false } })),
			SignUp: signedOut((h, { search }) => SignInPage(h, { props: { heading: "Create an account", returnTo: search.returnTo, signsUp: true } })),
		},
		parts: parts.own.has("warm list") ? [{ warm: [api.notes.list.query()] }] : [],
		shell: (h, page) => {
			breaks(parts, "menu");
			return h.div(Menu(h, {}), page);
		},
	});
}
