import { Effect } from "effect";
import type { Identity, SessionUser } from "#identity.ts";
import { asUser } from "#server/asUser.ts";
import type { BetterAuthDatabaseHooks, BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import { resolveRole } from "#server/resolveRole.ts";

export type PrepareGuest<R> = Effect.Effect<void, BetterAuthHookError, Identity | R | SessionUser>;

export function guestHooks<R>(
	{ guests, roles }: Pick<AuthDeclaration, "guests" | "roles">,
	prepare: PrepareGuest<R> = Effect.void,
): BetterAuthDatabaseHooks<R> | undefined {
	if (guests === undefined || roles === undefined) {
		return undefined;
	}
	return {
		user: {
			create: {
				after: (user, endpoint) =>
					Effect.gen(function* () {
						// Better Auth stores the guest before their session, so a guest who could not be prepared is never signed in.
						if (endpoint?.path === "/sign-in/anonymous") {
							const { email, emailVerified, id, name } = user;
							const access = yield* Effect.orDie(resolveRole(roles, guests.role));
							yield* prepare.pipe(asUser({ email, emailVerified, id, name, ...access }));
						}
					}),
				before: (user) => Effect.succeed("isAnonymous" in user && user.isAnonymous === true ? { data: { ...user, role: guests.role } } : true),
			},
		},
	};
}
