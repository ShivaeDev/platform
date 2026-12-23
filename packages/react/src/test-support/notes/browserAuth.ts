import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Permission } from "@shivaedev/access/permission.ts";
import { authAction } from "#client/authAction.ts";
import { authSession, type SessionRuntime } from "#client/authSession.ts";

const Answer = Schema.fromJsonString(
	Schema.NullOr(
		Schema.Struct({
			session: Schema.Struct({ expiresAt: Schema.DateFromString, id: Schema.String }),
			user: Schema.Struct({
				email: Schema.String,
				emailVerified: Schema.Boolean,
				id: Schema.String,
				name: Schema.String,
				permissions: Schema.Array(Permission),
			}),
		}),
	),
);

class AuthRefused extends Schema.TaggedError<AuthRefused>()("AuthRefused", { message: Schema.String }) {}

// The browser's side of signing in and out, as an auth library would give it to the app.
export function browserAuth(fetch: typeof globalThis.fetch, runtime: SessionRuntime) {
	const ask = Effect.fnUntraced(function* (path: string, init?: RequestInit) {
		const response = yield* Effect.tryPromise((signal) => fetch(path, { ...init, signal }));
		const text = yield* Effect.tryPromise(() => response.text());
		return response.ok ? text : yield* new AuthRefused({ message: text });
	});
	const read = Effect.flatMap(ask("/session"), Schema.decodeEffect(Answer));
	const session = authSession(read, { runtime });
	return {
		deleteAccount: ask("/delete-account", { method: "POST" }),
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
