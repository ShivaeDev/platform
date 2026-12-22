import { Clock, Effect, Layer, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Permission } from "@shivaedev/access/permission.ts";
import { browserSessionMemory } from "@shivaedev/identity/client/adapters/browserSessionMemory.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { authAction } from "#client/authAction.ts";
import { type AuthSession, authSession, type SessionRuntime } from "#client/authSession.ts";
import type { AppParts } from "#test/notes/appParts.ts";

const Answer = Schema.fromJsonString(
	Schema.NullOr(
		Schema.Struct({
			session: Schema.Struct({ expiresAt: Schema.DateFromString, id: Schema.String }),
			user: Schema.Struct({ id: Schema.String, permissions: Schema.Array(Permission) }),
		}),
	),
);

class AuthRefused extends Schema.TaggedError<AuthRefused>()("AuthRefused", { message: Schema.String }) {}

export function remembered(): string | null {
	return globalThis.localStorage.getItem("@shivaedev/identity/session");
}

// The browser's side of signing in and out, as an auth library would give it to the app.
export const browserAuth = Effect.fnUntraced(function* (fetch: typeof globalThis.fetch, runtime: SessionRuntime, { own }: AppParts) {
	const memory = Layer.merge(browserSessionMemory, Layer.succeed(Clock.Clock, yield* Clock.Clock));
	const ask = Effect.fnUntraced(function* (path: string, init?: RequestInit) {
		const response = yield* Effect.tryPromise((signal) => fetch(path, { ...init, signal }));
		const text = yield* Effect.tryPromise(() => response.text());
		return response.ok ? text : yield* new AuthRefused({ message: text });
	});
	const read = Effect.flatMap(ask("/session"), Schema.decodeEffect(Answer));
	const remembering = own.has("remembered session") ? authSession(read, { remember: memory, runtime }) : undefined;
	const session: AuthSession<Pick<RememberedSession, "user"> | null, Effect.Error<typeof read>> = remembering ?? authSession(read, { runtime });
	const signOut = ask("/sign-out", { method: "POST" });
	return {
		deleteAccount: ask("/delete-account", { method: "POST" }),
		session,
		signIn: Atom.fn<string>()((name) =>
			ask("/sign-in", { body: JSON.stringify({ name }), headers: { "content-type": "application/json" }, method: "POST" }).pipe(
				Effect.andThen(session.refresh),
			),
		),
		signOut: authAction<void, string, unknown>(() => remembering?.signOut(signOut) ?? signOut),
	};
});

export type BrowserAuth = Effect.Success<ReturnType<typeof browserAuth>>;
