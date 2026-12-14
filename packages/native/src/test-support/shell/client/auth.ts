import { createAuthClient } from "better-auth/react";
import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AuthFailure } from "@shivaedev/identity/client/AuthFailure.ts";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { browserSessionMemory } from "@shivaedev/identity/client/adapters/browserSessionMemory.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { authAction } from "@shivaedev/react/client/authAction.ts";
import { authSession } from "@shivaedev/react/client/authSession.ts";

export interface AuthActions {
	readonly signIn: Atom.AtomResultFn<{ readonly email: string; readonly password: string }, unknown, AuthFailure>;
	readonly signOut: Atom.AtomResultFn<void, unknown, AuthFailure>;
}

// The auth an application writes for its web page, which takes the installed app's credential when there is one.
export function makeAuth(options: { readonly baseUrl: string; readonly credential?: Layer.Layer<SessionCredential> }) {
	const client = createAuthClient({
		"baseURL": options.baseUrl,
		plugins: options.credential === undefined ? [] : [sessionCredentialPlugin(options.credential)],
	});
	const session = authSession(
		readSession((signal) => client.getSession({ fetchOptions: { signal }, query: { disableCookieCache: true } })),
		{ remember: browserSessionMemory, runtime: Atom.runtime(Layer.empty) },
	);
	const actions: AuthActions = {
		signIn: authAction(authCall((credentials, signal) => client.signIn.email(credentials, { signal }))),
		signOut: Atom.fn<void>()(() => session.signOut(authCall((_: undefined, signal) => client.signOut({ fetchOptions: { signal } }))(undefined))),
	};
	return { actions, session };
}

export type Auth = ReturnType<typeof makeAuth>;
