import type { BetterAuthClientPlugin } from "better-auth/client";
import { createAuthClient } from "better-auth/react";
import type { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type AccountClient, accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { authSession } from "#client/authSession.ts";
import { hostOrigin } from "#client/hostOrigin.ts";

export interface AuthActions extends Omit<AccountClient, "signOut"> {
	readonly signOut: Atom.AtomResultFn<void, unknown, Effect.Error<ReturnType<AccountClient["signOut"]["run"]>>>;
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
			...(fetch === undefined ? {} : { customFetchImpl: fetch }),
			plugins: requestPlugins.flatMap(({ fetchPlugins }) => fetchPlugins),
		},
	});
	const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));
	const account = accountClient(client);
	const actions: AuthActions = { ...account, signOut: Atom.fn<void>()(() => account.signOut.run({})) };
	return { actions, client, session };
}

export type Auth = Pick<ReturnType<typeof makeAuth>, "actions" | "session">;
