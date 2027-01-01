import { createAuthClient } from "better-auth/react";
import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { authAction } from "@shivaedev/client/authAction.ts";
import { authSession, type SessionRuntime } from "@shivaedev/client/authSession.ts";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { AuthFailure } from "@shivaedev/identity/client/AuthFailure.ts";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { accountCommand } from "@shivaedev/identity/client/accountCommand.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";

class AuthRefused extends Schema.TaggedError<AuthRefused>()("AuthRefused", { message: Schema.String }) {}

const isRefusal = Schema.is(Schema.Literals(["INVALID_TOKEN", "INVALID_USER", "SIGN_IN_TO_CONFIRM"]));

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
		confirmEmail: accountCommand("confirmEmail", { token: Schema.String }, ({ token }) =>
			Effect.mapError(
				ask("/confirm-email", { body: JSON.stringify({ token }), headers: { "content-type": "application/json" }, method: "POST" }),
				(cause) => new AuthFailure({ cause, code: isRefusal(cause.message) ? cause.message : "UNKNOWN" }),
			),
		),
		deleteAccount: ask("/delete-account", { method: "POST" }),
		isSigningIn: () => signingIn,
		sendConfirmation: accountCommand(
			"sendConfirmation",
			{ "callbackURL": Schema.optionalKey(Schema.String), email: Schema.String },
			() => Effect.void,
		),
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
