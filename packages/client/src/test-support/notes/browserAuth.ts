import { createAuthClient } from "better-auth/client";
import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { authAction } from "#authAction.ts";
import { authSession, type SessionRuntime } from "#authSession.ts";
import { hostOrigin } from "#hostOrigin.ts";

class AuthRefused extends Schema.TaggedError<AuthRefused>()("AuthRefused", { message: Schema.String }) {}

// The browser's side of signing in and out, as an auth library would give it to the app.
export function browserAuth(fetch: typeof globalThis.fetch, runtime: SessionRuntime) {
	const ask = Effect.fnUntraced(function* (path: string, init?: RequestInit) {
		const response = yield* Effect.tryPromise((signal) => fetch(path, { ...init, signal }));
		const text = yield* Effect.tryPromise(() => response.text());
		return response.ok ? text : yield* new AuthRefused({ message: text });
	});
	const client = createAuthClient({ "baseURL": hostOrigin(), fetchOptions: { customFetchImpl: fetch } });
	const session = authSession(
		readSession((signal) => client.getSession({ fetchOptions: { signal } })),
		{ runtime },
	);
	let signingIn = false;
	function signsIn(is: boolean) {
		return Effect.sync(() => {
			signingIn = is;
		});
	}
	return {
		changePassword: accountClient(client).changePassword,
		isSigningIn: () => signingIn,
		session,
		signIn: Atom.fn<string>()((name) =>
			ask("/sign-in", { body: JSON.stringify({ name }), headers: { "content-type": "application/json" }, method: "POST" }).pipe(
				Effect.andThen(session.refresh),
				(signing) =>
					Effect.acquireUseRelease(
						signsIn(true),
						() => signing,
						() => signsIn(false),
					),
			),
		),
		signOut: authAction<void, string, unknown>(() => ask("/sign-out", { method: "POST" })),
	};
}

export type BrowserAuth = ReturnType<typeof browserAuth>;
