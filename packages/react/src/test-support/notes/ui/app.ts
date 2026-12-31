import type { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Connected } from "@shivaedev/client/ui/connect.ts";
import { failureView } from "@shivaedev/client/ui/failureView.ts";
import { allowed, anybody, marketing, signedIn, signedOut, visitorsSee } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import type { Notes } from "#test/notes/Notes.ts";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { editPage } from "#test/notes/ui/editPage.ts";
import { failureScreen, listFailure, listLoading } from "#test/notes/ui/failures.ts";
import { findPage } from "#test/notes/ui/findPage.ts";
import { helpPage } from "#test/notes/ui/helpPage.ts";
import { listPage } from "#test/notes/ui/listPage.ts";
import { AboutPage, Welcome } from "#test/notes/ui/marketingPages.ts";
import { menu } from "#test/notes/ui/menu.ts";
import { noticeCard } from "#test/notes/ui/noticeCard.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { signInPage } from "#test/notes/ui/signInPage.ts";
import { AccountPage, everythingPage, notebooksPage } from "#test/notes/ui/smallPages.ts";

interface NotesAppOptions extends Connected<{ readonly notes: typeof Notes }> {
	readonly auth: BrowserAuth;
	readonly device: Layer.Layer<never>;
	readonly onConnect: (registry: AtomRegistry.AtomRegistry) => void;
	readonly parts: AppParts;
}

export function notesApp({ api, auth, client, device, onConnect, parts }: NotesAppOptions) {
	const EverythingPage = everythingPage(api);
	const FindPage = findPage(api);
	const HelpPage = helpPage(api);
	const ListPage = listPage(api);
	const Menu = menu(api, client, parts);
	const NotebooksPage = notebooksPage(api);
	const NotePage = editPage(api);
	const SignInPage = signInPage(auth);
	return sessionApp(NotesRoute, {
		auth: { actions: auth, session: auth.session },
		client,
		device,
		failure: (h, failed) => {
			if (!failed.whole) {
				return parts.own.has("look for its lists") ? listFailure(h, failed) : failureView(h, failed);
			}
			breaks(parts, "failure screen");
			return parts.own.has("failure screen") ? failureScreen(h, failed) : failureView(h, failed);
		},
		...(parts.own.has("look for its lists") ? { loading: listLoading } : {}),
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
			About: marketing((h) => AboutPage(h, {})),
			Account: signedIn((h) => AccountPage(h, {})),
			Everything: allowed(ReadEverything, EverythingPage),
			Figures: allowed(ReadEverything, (h) => h.main(h.h1("Notes per person"))),
			Find: signedIn((h, route) => FindPage(h, { props: { route } })),
			Help: anybody((h) => HelpPage(h, {})),
			List: parts.own.has("marketing pages")
				? visitorsSee(
						signedIn(ListPage),
						marketing((h) => Welcome(h, {})),
					)
				: signedIn(ListPage),
			Missing: anybody((h) => h.h1("There is no page here")),
			Note: signedIn(NotePage, ({ params }) => params),
			Notebooks: signedIn(NotebooksPage),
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
