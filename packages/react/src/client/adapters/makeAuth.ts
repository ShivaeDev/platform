import type { BetterAuthClientPlugin } from "better-auth/client";
import { createAuthClient } from "better-auth/react";
import { Effect, type Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { type AccountClient, accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { sessionFetch } from "#client/adapters/earlySession.ts";
import { authSession } from "#client/authSession.ts";
import { hostOrigin } from "#client/hostOrigin.ts";

// Its answer comes once the app knows the new session, so a form stays busy until the person's own page replaces it.
type Entering<TCommand extends AccountClient["signIn"] | AccountClient["signUp"]> = Omit<TCommand, "run"> & {
	readonly run: (
		...input: Parameters<TCommand["run"]>
	) => Effect.Effect<Effect.Success<ReturnType<TCommand["run"]>>, Effect.Error<ReturnType<TCommand["run"]>>, AtomRegistry>;
};

export interface AuthActions extends Omit<AccountClient, "signIn" | "signOut" | "signUp"> {
	readonly signIn: Entering<AccountClient["signIn"]>;
	readonly signOut: Atom.AtomResultFn<void, unknown, Effect.Error<ReturnType<AccountClient["signOut"]["run"]>>>;
	readonly signUp: Entering<AccountClient["signUp"]>;
}

// A plugin that only changes requests, such as the one for account preferences.
interface RequestPlugin {
	readonly fetchPlugins: NonNullable<BetterAuthClientPlugin["fetchPlugins"]>;
	readonly id: string;
}

export interface AuthOptions {
	readonly credential?: Layer.Layer<SessionCredential> | undefined;
	readonly fetch?: typeof globalThis.fetch | undefined;
	readonly plugins?: readonly RequestPlugin[] | undefined;
}

export function makeAuth({ credential, fetch, plugins = [] }: AuthOptions = {}) {
	const requestPlugins = credential === undefined ? plugins : [...plugins, sessionCredentialPlugin(credential)];
	const client = createAuthClient({
		"baseURL": hostOrigin(),
		fetchOptions: {
			customFetchImpl: fetch ?? sessionFetch,
			plugins: requestPlugins.flatMap(({ fetchPlugins }) => fetchPlugins),
		},
	});
	const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));
	const account = accountClient(client);
	const { signIn, signOut, signUp } = account;
	const enters = Effect.ignore(session.refresh);
	const actions: AuthActions = {
		...account,
		signIn: { ...signIn, run: (input) => Effect.tap(signIn.run(input), enters) },
		signOut: Atom.fn<void>()(() => signOut.run({})),
		signUp: { ...signUp, run: (input) => Effect.tap(signUp.run(input), ({ signedIn }) => (signedIn ? enters : Effect.void)) },
	};
	return { actions, client, session };
}

export type Auth = Pick<ReturnType<typeof makeAuth>, "actions" | "session">;
