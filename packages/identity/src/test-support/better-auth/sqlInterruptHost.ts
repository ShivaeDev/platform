import { ConfigProvider, Effect, Layer, Option, Schema } from "effect";
import { Headers as HttpHeaders, HttpRouter } from "effect/http";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { AUTH_TEST_SECRET, signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { appOptions, DEFAULT_ROLE } from "#test/app/database.ts";
import { Roles } from "#test/app/roles.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";
import { heldDatabase } from "#test/better-auth/heldDatabase.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";

export type AuthCall = "session lookup" | "provider-account lookup" | "mounted request";
const SessionReply = Schema.Struct({ user: Schema.Struct({ name: Schema.String }) });
const ORIGIN = "http://localhost:3000";
// Better Auth sees only the request, so the caller rides along in a header to tell whose calls are still unwinding.
const CALLER = "x-story-caller";
const isRefusal = Schema.is(Schema.Struct({ body: Schema.Struct({ code: Schema.String }) }));

function answerCode(reason: unknown): string {
	return isRefusal(reason) ? reason.body.code : String(reason);
}

export const sqlInterruptHost = Effect.gen(function* () {
	const held = heldDatabase(yield* betterAuthDatabase());
	// These stories read what Better Auth writes to the console, which the app itself keeps quiet.
	const options = { ...appOptions, "baseURL": ORIGIN, database: held.pool, logger: {} };
	const env = { "AUTH_RATE_LIMIT_ENABLED": "false", "BETTER_AUTH_SECRET": AUTH_TEST_SECRET };
	const mounted = yield* betterAuthMount({ defaultRole: DEFAULT_ROLE, options, roles: Roles }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))),
	);
	const calls = new Map<string, Promise<unknown>[]>();
	function track<A>(headers: Headers, call: Promise<A>): Promise<A> {
		const caller = headers.get(CALLER) ?? "";
		calls.set(caller, [...(calls.get(caller) ?? []), call]);
		return call;
	}
	const handler = mounted.auth.handler;
	mounted.auth.handler = (request) => track(request.headers, handler(request));
	const app = HttpRouter.toWebHandler(Layer.merge(mounted.routes, hostRequestLimit), { disableLogger: true });
	yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));
	aroundApi(mounted.auth, "getSession", (headers, lookup) => track(headers, lookup()));
	aroundApi(mounted.auth, "listUserAccounts", (headers, lookup) => track(headers, lookup()));
	const { provider } = mounted.sessions;
	function settledCalls(caller?: string) {
		return Effect.suspend(() => {
			const started = caller === undefined ? [...calls.values()].flat() : calls.get(caller);
			return started === undefined
				? Effect.die(new Error(`${caller} started no Better Auth call`))
				: Effect.promise(() => Promise.allSettled(started));
		});
	}
	return {
		answers: (caller: string) =>
			Effect.map(settledCalls(caller), (settled) => settled.map((call) => (call.status === "rejected" ? answerCode(call.reason) : "answered"))),
		call: Effect.fnUntraced(function* (kind: AuthCall, signedIn: Headers, caller: string) {
			const headers = new Headers(signedIn);
			headers.set(CALLER, caller);
			if (kind === "mounted request") {
				const reply = yield* Effect.tryPromise((signal) => app.handler(new Request(`${ORIGIN}/api/auth/get-session`, { headers, signal })));
				return Schema.decodeUnknownSync(SessionReply)(yield* Effect.tryPromise(() => reply.json())).user.name;
			}
			const session = Option.getOrThrow(yield* provider.get(HttpHeaders.fromInput(headers)));
			if (kind === "provider-account lookup") {
				return (yield* session.user.providerAccounts).map(({ accountId }) => accountId).join(",");
			}
			return session.user.name;
		}),
		held,
		mint: () =>
			signedInUser(mounted.auth, {
				email: "alice@interrupt.test",
				name: "alice",
				providerAccounts: [{ accountId: "alice-github", providerId: "github" }],
			}),
		settled: (caller?: string) => Effect.asVoid(settledCalls(caller)),
	};
});
