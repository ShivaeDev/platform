import { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { type AppClient, connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { anybody, signedIn, signedOut } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { push } from "#client/parts/push.ts";
import { phonesPart } from "#client/phonesPart.ts";
import { startNative } from "#client/startNative.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import { Notes } from "#test/shell/notes.ts";
import { listPage } from "#test/shell/ui/listPage.ts";
import { ShellRoute } from "#test/shell/ui/Route.ts";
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
							Join: signedIn((h, { params }) => h.h1(`Join ${params.code}`)),
							List: signedIn((h) => ListPage(h, {})),
							Missing: anybody((h) => h.h1("There is no page here")),
							Settings: signedIn((h) => h.main(h.h1("Settings"), h.a.attr("href", ShellRoute.List.href()).children("Your notes"))),
							SignIn: signedOut((h) => SignInPage(h, {})),
						},
						parts: [phonesPart(api.phones, client)],
					}),
				);
			},
			{ push },
		),
	);
}
