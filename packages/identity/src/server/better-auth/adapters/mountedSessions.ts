import { Clock, Effect, Option, Predicate, Schema, Struct } from "effect";
import type { Headers as HttpHeaders } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import type { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { type ProviderAccountValue, SessionUserSchema } from "#identity.ts";
import { authCall } from "#server/adapters/authCall.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { sessionHeaders } from "#server/better-auth/bearerSessions.ts";
import { recentSignIn } from "#server/better-auth/recentSignIn.ts";
import type { PolicyStorage, SignInGate } from "#server/better-auth/signInGate.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { ProviderAccountsSessionShape, SessionProvider } from "#server/session.ts";

// Permissions come from the roles alone, and the session says how recent the sign-in is. A person can write fields of those names on their
// own record, so the record's are left out.
const StoredUser = Schema.Struct({
	...Struct.omit(SessionUserSchema.fields, ["permissions", "recentSignIn"]),
	isAnonymous: Schema.optionalKey(Schema.NullOr(Schema.Boolean)),
});
const AuthSession = Schema.NullOr(Schema.Struct({ session: Schema.Struct({ createdAt: Schema.Date, expiresAt: Schema.Date }), user: StoredUser }));
const ProviderAccounts = Schema.Array(Schema.Struct({ accountId: Schema.String, providerId: Schema.String }));
const AuthCall = Schema.declare((value): value is (options: object) => Promise<unknown> => typeof value === "function");
// Better Auth renews a session once a day and sends the browser its new cookie with that answer. These reads answer no browser, so a
// renewal here would lose the cookie, and she would be signed out a week after her sign-in. The auth route renews instead. A bearer has no
// cookie to lose, and a phone's widgets never ask the auth route, so it is renewed here.
function renewal(headers: Headers) {
	return { disableRefresh: headers.has("cookie") };
}
type AccountLookup = Effect.Effect<readonly ProviderAccountValue[], AuthUnavailable | Unauthorized>;

interface SessionStorage extends PolicyStorage {
	readonly authCookies: { readonly sessionToken: { readonly name: string } };
	readonly sessionConfig: { readonly freshAge: number };
}

export interface MountedAuth {
	readonly $context: Promise<SessionStorage>;
	readonly api: object;
}

export function mountedSessions(
	auth: MountedAuth,
	gate: SignInGate | undefined,
	bearerSessions: boolean,
	roles?: RoleSet,
): { readonly roles?: RoleSet; readonly provider: SessionProvider<ProviderAccountsSessionShape> } {
	function api(name: "getSession" | "listUserAccounts") {
		return Schema.decodeUnknownSync(AuthCall)(Reflect.get(auth.api, name));
	}
	function storage() {
		return auth.$context;
	}
	function providerAccounts(headers: Headers): AccountLookup {
		return authCall(async () => Schema.decodeUnknownSync(ProviderAccounts)(await api("listUserAccounts")({ headers, query: renewal(headers) }))).pipe(
			Effect.catch(
				({ cause }): Effect.Effect<never, AuthUnavailable | Unauthorized> =>
					Predicate.hasProperty(cause, "statusCode") && cause.statusCode === HttpStatus.fromLiteral("Unauthorized")
						? Effect.fail(unauthorized())
						: providerFailure(cause),
			),
		);
	}
	const lookup = Effect.fnUntraced(function* (headers: Headers) {
		const found = yield* authCall(async () =>
			Schema.decodeUnknownSync(AuthSession)(await api("getSession")({ asResponse: false, headers, query: renewal(headers), returnHeaders: false })),
		).pipe(Effect.catch((error) => providerFailure(error.cause)));
		const now = yield* Clock.currentTimeMillis;
		if (found === null || found.session.expiresAt.getTime() <= now) {
			return Option.none();
		}
		const { freshAge } = (yield* fromStorage(storage)).sessionConfig;
		const recent = recentSignIn(found.session.createdAt, freshAge, now);
		return Option.some({ user: { ...found.user, providerAccounts: providerAccounts(headers), recentSignIn: recent } });
	});
	const betterAuthSession = Effect.fn("Identity.betterAuthSession")(function* (headers: HttpHeaders.Headers) {
		const context = gate !== undefined || bearerSessions ? yield* fromStorage(storage) : undefined;
		const transport = new Headers(headers);
		const session = yield* lookup(
			bearerSessions && context !== undefined ? sessionHeaders(transport, context.authCookies.sessionToken.name) : transport,
		);
		if (gate === undefined || Option.isNone(session) || context === undefined) {
			return session;
		}
		const userId = session.value.user.id;
		const admitted = yield* gate.admitsUser(context, userId).pipe(Effect.catch(providerFailure));
		if (admitted) {
			return session;
		}
		yield* fromStorage(() => context.internalAdapter.deleteUserSessions(userId));
		yield* Effect.logInfo("The sign-in policy revoked a user's sessions").pipe(Effect.annotateLogs({ userId }));
		return Option.none<{ readonly user: ProviderAccountsSessionShape["user"] }>();
	});
	return { ...(roles === undefined ? {} : { roles }), provider: { get: betterAuthSession } };
}
