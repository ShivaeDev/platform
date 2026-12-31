import type { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Connected } from "@shivaedev/client/ui/connect.ts";
import { failureView } from "@shivaedev/client/ui/failureView.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import type { Notes } from "#test/notes/Notes.ts";
import { editPage } from "#test/notes/ui/editPage.ts";
import { failureScreen, listFailure, listLoading } from "#test/notes/ui/failures.ts";
import { findPage } from "#test/notes/ui/findPage.ts";
import { helpPage, VisitorsHelpPage } from "#test/notes/ui/helpPage.ts";
import { listPage } from "#test/notes/ui/listPage.ts";
import { AboutPage, WelcomePage } from "#test/notes/ui/marketingPages.ts";
import { menu } from "#test/notes/ui/menu.ts";
import { noticeCard } from "#test/notes/ui/noticeCard.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { signInPages } from "#test/notes/ui/signInPages.ts";
import { AccountPage, everythingPage, FiguresPage, MissingPage, notebooksPage } from "#test/notes/ui/smallPages.ts";

interface NotesAppOptions extends Connected<{ readonly notes: typeof Notes }> {
	readonly auth: BrowserAuth;
	readonly device: Layer.Layer<never>;
	readonly onConnect: (registry: AtomRegistry.AtomRegistry) => void;
	readonly parts: AppParts;
}

export function notesApp({ api, auth, client, device, onConnect, parts }: NotesAppOptions) {
	const ListPage = listPage(api);
	const Menu = menu(api, client, parts);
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
			About: AboutPage,
			Account: AccountPage,
			Everything: everythingPage(api),
			Figures: FiguresPage,
			Find: findPage(api),
			Help: helpPage(api),
			List: ListPage,
			Missing: MissingPage,
			Note: editPage(api),
			Notebooks: notebooksPage(api),
			...signInPages(auth),
			VisitorsHelp: VisitorsHelpPage,
			// Without a page of its own for visitors, the app has the list at both names of "/".
			Welcome: parts.own.has("marketing pages") ? WelcomePage : ListPage,
		},
		parts: parts.own.has("warm list") ? [{ warm: [api.notes.list.query()] }] : [],
		shell: (h, page) => {
			breaks(parts, "menu");
			return h.div(Menu(h, {}), page);
		},
	});
}
