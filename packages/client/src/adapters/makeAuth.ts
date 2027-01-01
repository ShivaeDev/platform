import { type BetterAuthClientPlugin, createAuthClient } from "better-auth/client";
import { Effect, type Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import type { AuthActions } from "#Auth.ts";
import { authSession } from "#authSession.ts";
import { hostOrigin } from "#hostOrigin.ts";
import { returnPath } from "#returnPath.ts";

// The page that somebody wanted before they had to sign up. Anyone can write the address of a link, so only a page of this app counts.
function wantedPage() {
	const { href, search } = window.location;
	return returnPath(new URLSearchParams(search).get("returnTo") ?? "/", href);
}

export interface AuthOptions {
	readonly credential?: Layer.Layer<SessionCredential> | undefined;
	readonly fetch?: typeof globalThis.fetch | undefined;
}

export function makeAuth({ credential, fetch = (input, init) => globalThis.fetch(input, init) }: AuthOptions = {}) {
	const plugins: NonNullable<BetterAuthClientPlugin["fetchPlugins"]> = [
		...preferencesPlugin().fetchPlugins,
		...(credential === undefined ? [] : sessionCredentialPlugin(credential).fetchPlugins),
	];
	const client = createAuthClient({
		"baseURL": hostOrigin(),
		fetchOptions: {
			customFetchImpl: fetch,
			plugins,
		},
	});
	const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));
	const account = accountClient(client);
	const { signIn, signInWithCode, signOut, signUp, startGuest } = account;
	const enters = Effect.ignore(session.refresh);
	const actions: AuthActions = {
		...account,
		signIn: { ...signIn, run: (input) => Effect.tap(signIn.run(input), enters) },
		signInWithCode: { ...signInWithCode, run: (input) => Effect.tap(signInWithCode.run(input), enters) },
		signOut: Atom.fn<void>()(() => signOut.run({})),
		signUp: {
			...signUp,
			run: (input) =>
				Effect.tap(
					Effect.suspend(() => signUp.run({ "callbackURL": wantedPage(), ...input })),
					({ signedIn }) => (signedIn ? enters : Effect.void),
				),
		},
		startGuest: { ...startGuest, run: (input) => Effect.tap(startGuest.run(input), enters) },
	};
	return { actions, client, session };
}
