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
import { Authenticated, AuthenticatedUser, AuthenticatedUserWithProviderAccounts, MaybeAuthenticated } from "#middleware.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { lookupSession, sessionRequest } from "#server/lookupSession.ts";
import { providerAccountsUser } from "#server/providerAccountsUser.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
export interface SessionShape {
	readonly user: {
		readonly id: string;
		readonly isAnonymous?: boolean | null | undefined;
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
export function asCaller({ id, isAnonymous }: SessionShape["user"]) {
	const viewer = isAnonymous === true ? { guest: true as const, id } : { id };
	return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
		Effect.andThen(Effect.annotateCurrentSpan("user.id", id), effect).pipe(
			Effect.provideService(Identity, { id }),
			Effect.provideService(CurrentViewer, Option.some(viewer)),
			Effect.annotateLogs({ userId: id }),
		);
}
export function authenticatedLayer() {
	return Layer.effect(
		Authenticated,
		Effect.map(
			SessionPolicy,
			(policy) =>
				(effect, { headers, rpc }) =>
					Effect.gen(function* () {
						const { user } = yield* requireSession(headers, rpc._tag);
						return yield* effect.pipe(recheckEachUpdate(rpc, user.id, resolveSession(headers, rpc._tag)), asCaller(user));
					}).pipe(Effect.provideService(SessionPolicy, policy)),
		),
	);
}
export function maybeAuthenticatedLayer() {
	return Layer.effect(
		MaybeAuthenticated,
		Effect.map(
			SessionPolicy,
			(policy) =>
				(effect, { headers, rpc }) =>
					Effect.gen(function* () {
						const session = yield* resolveSession(headers, rpc._tag);
						if (Option.isNone(session)) {
							const invocation = effect.pipe(Effect.provideService(CurrentViewer, Option.none()));
							return yield* Effect.provideService(invocation, OptionalIdentity, Option.none());
						}
						const { id } = session.value.user;
						return yield* effect.pipe(
							recheckEachUpdate(rpc, id, resolveSession(headers, rpc._tag)),
							Effect.provideService(OptionalIdentity, Option.some({ id })),
							// What is open to strangers is open to a guest.
							asCaller({ id }),
						);
					}).pipe(Effect.provideService(SessionPolicy, policy)),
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
			return yield* effect.pipe(Effect.provideService(SessionUser, user), asCaller(session.user));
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
				asCaller(session.user),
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
