import { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { type AppClient, connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { push } from "#client/parts/push.ts";
import { startNative } from "#client/startNative.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import { Notes } from "#test/shell/notes.ts";
import { listPage } from "#test/shell/ui/listPage.ts";
import { ConversationPage, JoinPage, MissingPage, RemindersPage, SettingsPage } from "#test/shell/ui/pages.ts";
import { Returning, ShellRoute } from "#test/shell/ui/Route.ts";
import { signInPage } from "#test/shell/ui/signInPage.ts";

type Connected = (client: AppClient, registry: AtomRegistry.AtomRegistry) => unknown;

// The notes app's phone entry.
export function startPhone(nativeApp: ShellApp, connected: Connected = () => undefined) {
	const { api, client } = connect({ notes: Notes, phones: Phones });
	const ListPage = listPage(api.notes);
	return Layer.unwrap(
		startNative(
			nativeApp,
			({ credential }) => {
				const auth = makeAuth({ credential });
				const SignInPage = signInPage(auth);
				return openApp(
					sessionApp(ShellRoute, {
						auth,
						client,
						onConnect: (registry) => connected(client, registry),
						pages: {
							Conversation: ConversationPage,
							Join: JoinPage,
							List: page("/", { title: "Your notes", view: (h) => ListPage(h, {}), who: "signedIn" }),
							Missing: MissingPage,
							Reminders: RemindersPage,
							Settings: SettingsPage,
							SignIn: page("/sign-in", { search: Returning, title: "Sign in", view: (h) => SignInPage(h, {}), who: "signedOut" }),
						},
					}),
				);
			},
			{ push },
		),
	);
}
