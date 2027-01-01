import { Clock, Effect, Option, Predicate, Schema, Struct } from "effect";
import type { Headers as HttpHeaders } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import type { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { SessionUserSchema } from "#identity.ts";
import { authCall } from "#server/adapters/authCall.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { openSessionsByToken, type StoredSessions } from "#server/better-auth/adapters/openSessionsByToken.ts";
import { sessionHeaders } from "#server/better-auth/bearerSessions.ts";
import { recentSignIn } from "#server/better-auth/recentSignIn.ts";
import type { PolicyStorage, SignInGate } from "#server/better-auth/signInGate.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { Session, SessionProvider } from "#server/session.ts";

// Permissions come from the roles alone, and the session says how recent the sign-in is. A person can write fields of those names on their
// own record, so the record's are left out.
const StoredUser = SessionUserSchema.mapFields(Struct.omit(["permissions", "recentSignIn"]));
const AuthSession = Schema.Struct({
	session: Schema.Struct({ createdAt: Schema.Date, expiresAt: Schema.Date, id: Schema.String, token: Schema.String }),
	user: StoredUser,
});
const decodeStored = Schema.decodeUnknownEffect(Schema.NullOr(AuthSession));
const ProviderAccounts = Schema.Array(Schema.Struct({ accountId: Schema.String, providerId: Schema.String }));
const AuthCall = Schema.declare((value): value is (options: object) => Promise<unknown> => typeof value === "function");
// Better Auth renews a session once a day and sends the browser its new cookie with that answer. These reads answer no browser, so a
// renewal here would lose the cookie, and she would be signed out 90 days after her sign-in. The auth route renews instead. A bearer has no
// cookie to lose, and a phone's widgets never ask the auth route, so it is renewed here.
function renewal(headers: Headers) {
	return { disableRefresh: headers.has("cookie") };
}

interface SessionStorage extends PolicyStorage {
	readonly authCookies: { readonly sessionToken: { readonly name: string } };
	readonly internalAdapter: PolicyStorage["internalAdapter"] & StoredSessions;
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
): { readonly roles?: RoleSet; readonly provider: SessionProvider } {
	function api(name: "getSession" | "listUserAccounts") {
		return Schema.decodeUnknownSync(AuthCall)(Reflect.get(auth.api, name));
	}
	function linkedAccounts(headers: Headers) {
		return authCall(async () => Schema.decodeUnknownSync(ProviderAccounts)(await api("listUserAccounts")({ headers, query: renewal(headers) }))).pipe(
			Effect.catch(
				({ cause }): Effect.Effect<never, AuthUnavailable | Unauthorized> =>
					Predicate.hasProperty(cause, "statusCode") && cause.statusCode === HttpStatus.fromLiteral("Unauthorized")
						? Effect.fail(unauthorized())
						: providerFailure(cause),
			),
		);
	}
	const stillOpen = openSessionsByToken(async () => (await auth.$context).internalAdapter);
	const admitted = Effect.fnUntraced(function* (stored: unknown, headers: Headers): Effect.fn.Return<Option.Option<Session>, AuthUnavailable> {
		const { internalAdapter, sessionConfig } = yield* fromStorage(() => auth.$context);
		const found = yield* decodeStored(stored).pipe(Effect.catch(providerFailure));
		const now = yield* Clock.currentTimeMillis;
		if (found === null || found.session.expiresAt.getTime() <= now) {
			return Option.none();
		}
		const userId = found.user.id;
		if (gate !== undefined && !(yield* gate.admitsUser(userId).pipe(Effect.catch(providerFailure)))) {
			yield* fromStorage(() => internalAdapter.deleteUserSessions(userId));
			yield* Effect.logInfo("The sign-in policy revoked a user's sessions").pipe(Effect.annotateLogs({ userId }));
			return Option.none();
		}
		return Option.some({
			again: Effect.flatMap(stillOpen(found.session.token), (current) => admitted(current, headers)),
			linkedAccounts: linkedAccounts(headers),
			session: { id: found.session.id },
			user: { ...found.user, recentSignIn: recentSignIn(found.session.createdAt, sessionConfig.freshAge, now) },
		});
	});
	const betterAuthSession = Effect.fn("Identity.betterAuthSession")(function* (incoming: HttpHeaders.Headers) {
		const { authCookies } = yield* fromStorage(() => auth.$context);
		const headers = bearerSessions ? sessionHeaders(new Headers(incoming), authCookies.sessionToken.name) : new Headers(incoming);
		const found = yield* authCall(() => api("getSession")({ asResponse: false, headers, query: renewal(headers), returnHeaders: false })).pipe(
			Effect.catch((error) => providerFailure(error.cause)),
		);
		return yield* admitted(found, headers);
	});
	return { ...(roles === undefined ? {} : { roles }), provider: { get: betterAuthSession } };
}
