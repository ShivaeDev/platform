import { Effect, Layer, Option } from "effect";
import type { Headers } from "effect/http";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import {
	Identity,
	OptionalIdentity,
	SessionUser,
	type SessionUserValue,
	SessionUserWithProviderAccounts,
	type SessionUserWithProviderAccountsValue,
} from "#identity.ts";
import { AuthenticatedUser, AuthenticatedUserWithProviderAccounts, MaybeAuthenticated } from "#middleware.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { lookupSession, sessionRequest } from "#server/lookupSession.ts";
import { providerAccountsUser } from "#server/providerAccountsUser.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
export interface SessionShape {
	readonly user: {
		readonly id: string;
	};
}
export interface SessionProvider<TSession extends SessionShape> {
	readonly get: (headers: Headers.Headers) => Effect.Effect<Option.Option<TSession>, AuthUnavailable>;
}
export const resolveSession = Effect.fn("Identity.resolveSession")(function* (headers: Headers.Headers, rpc: string) {
	const request = yield* sessionRequest(headers, rpc);
	return yield* lookupSession(request.headers);
});
export const requireSession = Effect.fnUntraced(function* (headers: Headers.Headers, rpc: string) {
	const session = yield* resolveSession(headers, rpc);
	return Option.isSome(session) ? session.value : yield* unauthorized();
});
// Every guard runs what it lets through as its caller, so an operator who looks for a person finds all their calls.
export function asCaller(id: string) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.andThen(Effect.annotateCurrentSpan("user.id", id), effect).pipe(
			Effect.provideService(Identity, { id }),
			Effect.provideService(CurrentViewer, Option.some({ id })),
			Effect.annotateLogs({ userId: id }),
		);
}
export function withOptionalIdentity(headers: Headers.Headers, operation: string) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.gen(function* () {
			const caller = Option.map(yield* resolveSession(headers, operation), ({ user: { id } }) => ({ id }));
			const invocation = Effect.provideService(effect, OptionalIdentity, caller);
			return yield* Option.isSome(caller)
				? invocation.pipe(asCaller(caller.value.id))
				: Effect.provideService(invocation, CurrentViewer, Option.none());
		});
}
export function maybeAuthenticatedLayer() {
	return Layer.effect(
		MaybeAuthenticated,
		Effect.map(
			SessionPolicy,
			(policy) =>
				(effect, { headers, rpc }) =>
					Effect.flatMap(
						OptionalIdentity,
						Option.match({
							onNone: () => effect,
							onSome: ({ id }) => effect.pipe(recheckEachUpdate(rpc, id, resolveSession(headers, rpc._tag))),
						}),
					).pipe(withOptionalIdentity(headers, rpc._tag), Effect.provideService(SessionPolicy, policy)),
		),
	);
}
export interface UserSessionShape extends SessionShape {
	readonly user: SessionUserValue;
}
export function withSessionUser(headers: Headers.Headers, operation: string) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.gen(function* () {
			const session = yield* requireSession(headers, operation);
			const user = yield* decodeSessionUser(session.user);
			return yield* effect.pipe(Effect.provideService(SessionUser, user), asCaller(user.id));
		});
}
export function authenticatedUserLayer() {
	return Layer.effect(
		AuthenticatedUser,
		Effect.map(
			SessionPolicy,
			(policy) =>
				(effect, { headers, rpc }) =>
					effect.pipe(
						(invocation) => Effect.flatMap(Identity, ({ id }) => invocation.pipe(recheckEachUpdate(rpc, id, resolveSession(headers, rpc._tag)))),
						withSessionUser(headers, rpc._tag),
						Effect.provideService(SessionPolicy, policy),
					),
		),
	);
}

export interface ProviderAccountsSessionShape extends UserSessionShape {
	readonly user: SessionUserWithProviderAccountsValue;
}
export function withProviderAccountsUser(headers: Headers.Headers, operation: string) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.gen(function* () {
			const session = yield* requireSession(headers, operation);
			const { providerAccounts, ...user } = yield* providerAccountsUser(session.user);
			return yield* effect.pipe(
				Effect.provideService(SessionUser, user),
				Effect.provideService(SessionUserWithProviderAccounts, { ...user, providerAccounts }),
				asCaller(user.id),
			);
		});
}
export function authenticatedUserWithProviderAccountsLayer() {
	return Layer.effect(
		AuthenticatedUserWithProviderAccounts,
		Effect.map(
			SessionPolicy,
			(policy) =>
				(effect, { headers, rpc }) =>
					effect.pipe(
						(invocation) => Effect.flatMap(Identity, ({ id }) => invocation.pipe(recheckEachUpdate(rpc, id, resolveSession(headers, rpc._tag)))),
						withProviderAccountsUser(headers, rpc._tag),
						Effect.provideService(SessionPolicy, policy),
					),
		),
	);
}
