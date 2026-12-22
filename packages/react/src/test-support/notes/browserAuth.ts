import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { authAction } from "#client/authAction.ts";
import { authSession, type SessionRuntime } from "#client/authSession.ts";

const Answer = Schema.fromJsonString(
	Schema.NullOr(Schema.Struct({ user: Schema.Struct({ ...PermissionSession.fields.user.fields, id: Schema.String }) })),
);

class AuthRefused extends Schema.TaggedError<AuthRefused>()("AuthRefused", { status: Schema.Number }) {}

// The browser's side of signing in and out, as an auth library would give it to the app.
export function browserAuth(fetch: typeof globalThis.fetch, runtime: SessionRuntime) {
	const ask = Effect.fnUntraced(function* (path: string, init?: RequestInit) {
		const response = yield* Effect.tryPromise((signal) => fetch(path, { ...init, signal }));
		if (!response.ok) {
			return yield* new AuthRefused({ status: response.status });
		}
		return yield* Effect.tryPromise(() => response.text());
	});
	const session = authSession(Effect.flatMap(ask("/session"), Schema.decodeEffect(Answer)), { runtime });
	return {
		session,
		signIn: Atom.fn<string>()((name) =>
			ask("/sign-in", { body: JSON.stringify({ name }), headers: { "content-type": "application/json" }, method: "POST" }).pipe(
				Effect.andThen(session.refresh),
			),
		),
		signOut: authAction<void, string, unknown>(() => ask("/sign-out", { method: "POST" })),
	};
}

export type BrowserAuth = ReturnType<typeof browserAuth>;
