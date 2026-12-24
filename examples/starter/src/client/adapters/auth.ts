import { createAuthClient } from "better-auth/react";
import type { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type AccountClient, accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { authSession, type SessionRuntime } from "@shivaedev/react/client/authSession.ts";
import { hostOrigin } from "@shivaedev/react/client/hostOrigin.ts";

export type AppSession = PermissionSession & { readonly user: { readonly id: string }; readonly session?: { readonly id: string } };

export interface AuthActions extends Omit<AccountClient, "signOut"> {
	readonly signOut: Atom.AtomResultFn<void, unknown, Effect.Error<ReturnType<AccountClient["signOut"]["run"]>>>;
}

// The installed app on a phone passes the login that the phone keeps; the browser keeps its own in a cookie.
export function makeAuth(
	credential?: Layer.Layer<SessionCredential>,
	options: {
		readonly fetchOptions?: NonNullable<Parameters<typeof createAuthClient>[0]>["fetchOptions"];
		readonly runtime?: SessionRuntime | undefined;
	} = {},
) {
	const client = createAuthClient({
		"baseURL": hostOrigin(),
		plugins: credential === undefined ? [] : [sessionCredentialPlugin(credential)],
		...("fetchOptions" in options ? { fetchOptions: options.fetchOptions } : {}),
	});
	const session = authSession(
		readSession((signal) => client.getSession({ fetchOptions: { signal } })),
		{ runtime: options.runtime },
	);
	const account = accountClient(client);
	const actions: AuthActions = {
		...account,
		signOut: Atom.fn<void>()(() => account.signOut.run({})),
	};
	return { actions, client, session };
}

export type Auth = ReturnType<typeof makeAuth>;
