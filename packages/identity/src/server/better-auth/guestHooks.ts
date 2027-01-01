import { Effect } from "effect";
import type { Identity, SessionUser } from "#identity.ts";
import { asUser } from "#server/asUser.ts";
import { broken } from "#server/better-auth/adapters/hookRuntime.ts";
import type { BetterAuthDatabaseHooks, BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import type { RememberVisitor } from "#server/better-auth/rememberVisitor.ts";
import { resolveRole } from "#server/resolveRole.ts";

export type PrepareGuest<R> = Effect.Effect<void, BetterAuthHookError, Identity | R | SessionUser>;

interface GuestArrival<R> {
	readonly prepare: PrepareGuest<R> | undefined;
	readonly remember: RememberVisitor | undefined;
}

export function guestHooks<R>(
	{ guests, roles }: Pick<AuthDeclaration, "guests" | "roles">,
	{ prepare = Effect.void, remember }: GuestArrival<R>,
): BetterAuthDatabaseHooks<R> | undefined {
	if (guests === undefined || roles === undefined) {
		return undefined;
	}
	return {
		user: {
			create: {
				after: (user, endpoint) =>
					Effect.gen(function* () {
						if (endpoint?.path !== "/sign-in/anonymous") {
							return;
						}
						// Better Auth stores the guest before their session, so a guest who could not be prepared is never signed in.
						const { email, emailVerified, id, name } = user;
						if (remember !== undefined) {
							yield* Effect.orDie(remember(id, endpoint.headers));
						}
						const access = yield* Effect.orDie(resolveRole(roles, guests.role));
						yield* broken(prepare).pipe(asUser({ email, emailVerified, id, name, ...access }));
					}),
				before: (user) => Effect.succeed("isAnonymous" in user && user.isAnonymous === true ? { data: { ...user, role: guests.role } } : true),
			},
		},
	};
}
