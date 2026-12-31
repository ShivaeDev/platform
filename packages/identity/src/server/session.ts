import { Context, Effect, Option } from "effect";
import type { Headers } from "effect/http";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { AuthUnavailable, Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { CurrentSession, Identity, LinkedAccounts, SessionUser, type SessionUserValue } from "#identity.ts";
import { withCaller } from "#server/adapters/withCaller.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { transportOriginRequest } from "#server/origin.ts";
import { resolveRole } from "#server/resolveRole.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

export interface Session {
	readonly linkedAccounts?: LinkedAccounts["Service"]["list"];
	readonly session?: { readonly id: string };
	readonly user: SessionUserValue;
}
export interface SessionProvider {
	readonly get: (headers: Headers.Headers) => Effect.Effect<Option.Option<Session>, AuthUnavailable>;
}

const unknownAccounts = Effect.andThen(
	Effect.logError(
		"The session provider returned a session without linkedAccounts, so what asks for them fails with AuthUnavailable. A provider that serves LinkedAccounts returns linkedAccounts beside its user, an Effect of a list of accountId and providerId.",
	),
	Effect.fail(new AuthUnavailable({ message: "Authentication is temporarily unavailable" })),
);

const admittedHeaders = Effect.fnUntraced(function* (headers: Headers.Headers, rpc: string) {
	const policy = yield* SessionPolicy;
	const request = yield* transportOriginRequest(headers, rpc);
	const native = Option.exists(request.origin, (origin) => policy.nativeOrigins?.includes(origin) === true);
	if (!(native || policy.origin(request))) {
		const refused = Option.match(request.origin, { onNone: () => "a request without an Origin header", onSome: (origin) => `origin ${origin}` });
		yield* Effect.logWarning(
			`The session policy refused ${refused} calling ${rpc}. Add the origin to the policy's trusted origins if the application is served from it.`,
		);
		return yield* new Forbidden({ message: "Open this application from its own address to continue." });
	}
	return request.headers;
});

export const resolveSession = Effect.fn("Identity.resolveSession")(function* (headers: Headers.Headers, rpc: string) {
	const { provider, roles } = yield* SessionPolicy;
	const found = yield* provider.get(yield* admittedHeaders(headers, rpc));
	if (Option.isNone(found)) {
		return found;
	}
	const user = yield* decodeSessionUser(found.value.user);
	const access = roles === undefined ? {} : yield* resolveRole(roles, user.role);
	const session: Session = { ...found.value, user: { ...user, ...access } };
	return Option.some(session);
});
export const requireSession = Effect.fnUntraced(function* (headers: Headers.Headers, rpc: string) {
	const session = yield* resolveSession(headers, rpc);
	return Option.isSome(session) ? session.value : yield* unauthorized();
});

// What a session says about its person, for one call.
export const callerOf = Effect.fnUntraced(function* ({ linkedAccounts = unknownAccounts, session, user }: Session) {
	const list = yield* Effect.cached(
		Effect.map(linkedAccounts, (accounts) => accounts.map(({ accountId, providerId }) => ({ accountId, providerId }))),
	);
	return Context.make(Identity, { id: user.id }).pipe(
		Context.add(SessionUser, user),
		Context.add(LinkedAccounts, { list }),
		Context.add(
			CurrentSession,
			Option.map(Option.fromUndefinedOr(session), ({ id }) => id),
		),
		Context.add(CurrentViewer, Option.some({ id: user.id })),
	);
});

// Every guard runs what it lets through as its caller, so an operator who looks for a person finds all their calls.
export function asCaller(session: Session) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.andThen(Effect.annotateCurrentSpan("user.id", session.user.id), effect).pipe(
			withCaller(callerOf(session)),
			Effect.annotateLogs({ userId: session.user.id }),
		);
}

export function withSessionUser(headers: Headers.Headers, operation: string) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.flatMap(requireSession(headers, operation), (session) => effect.pipe(asCaller(session)));
}
