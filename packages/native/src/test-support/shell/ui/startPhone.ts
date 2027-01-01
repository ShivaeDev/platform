import { Layer } from "effect";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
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

// The notes app's phone entry.
export function startPhone(nativeApp: ShellApp) {
	const { api, client } = connect({ notes: Notes, phones: Phones });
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
						pages: {
							Conversation: ConversationPage,
							Join: JoinPage,
							List: listPage(api.notes),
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
