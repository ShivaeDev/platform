import type { BetterAuthOptions } from "better-auth";
import { Effect, Layer, type Scope } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { mountedSessions } from "#server/better-auth/adapters/mountedSessions.ts";
import { copyRoute } from "#server/better-auth/copyRoute.ts";
import type { BetterAuthDatabaseHooks } from "#server/better-auth/databaseHooks.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import type { BetterAuthEmails } from "#server/better-auth/emails.ts";
import type { PrepareGuest } from "#server/better-auth/guestHooks.ts";
import { betterAuthInstance } from "#server/better-auth/instance.ts";
import { mountedAccountDeletion } from "#server/better-auth/mountedAccountDeletion.ts";
import { AuthRouteHandler, mountRoutes } from "#server/better-auth/mountRoutes.ts";
import { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import type { SignInPolicy } from "#server/better-auth/signInGate.ts";
import { tables } from "#server/better-auth/tables.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { TrustedOriginsOptions } from "#server/trustedOrigins.ts";

export interface BetterAuthMountOptions<E = never, R = never> {
	readonly accountPreferences?: boolean;
	readonly databaseHooks?: BetterAuthDatabaseHooks<R> | undefined;
	readonly emails?: BetterAuthEmails<R> | undefined;
	readonly origin?: TrustedOriginsOptions | undefined;
	readonly prepareGuest?: PrepareGuest<R> | undefined;
	readonly roleSeed?: Effect.Effect<AccountRoleSeed<E>, E, R> | undefined;
	readonly signIn?: SignInPolicy | undefined;
}

const mountAuth = Effect.fn("Identity.mountAuth")(function* <const TOptions extends BetterAuthOptions, E = never, R = never>(
	declaration: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R> = {},
) {
	const { auth, gate, nativeOrigins, origin, runtime } = yield* betterAuthInstance(declaration, mount);
	const authRoutes = mountRoutes.pipe(
		Layer.provide(
			Layer.succeed(AuthRouteHandler, {
				handle: authRouteHandler(auth, { nativeOrigins, roles: declaration.roles, runRequest: runtime.runRequest }),
			}),
		),
	);
	const admitsUser = Effect.fn("Identity.admitsUser")((userId: string) =>
		gate === undefined ? Effect.succeed(true) : gate.admitsUser(userId).pipe(Effect.catch(providerFailure)),
	);
	const sessions = {
		...mountedSessions(auth, gate, nativeOrigins !== undefined, declaration.roles),
		accountDeletion: mountedAccountDeletion(declaration),
		authTables: tables(declaration.options),
		nativeOrigins,
		origin,
		signInProviders: (yield* fromStorage(() => auth.$context)).socialProviders.map(({ id, name }) => ({ id, name })),
	};
	return {
		admitsUser,
		auth,
		routes: Layer.merge(authRoutes, copyRoute(declaration, yield* SqlClient.SqlClient)),
		sessions,
	};
});

type Mounted<TOptions extends BetterAuthOptions, E, R> = ReturnType<typeof mountAuth<TOptions, E, R>>;

export function betterAuthMount<const TOptions extends BetterAuthOptions, E = never, R = never>(
	auth: AuthDeclaration<TOptions>,
	mount?: BetterAuthMountOptions<E, R> & { readonly emails?: undefined },
): Effect.Effect<Effect.Success<Mounted<TOptions, E, R>>, Effect.Error<Mounted<TOptions, E, R>>, R | Scope.Scope | SqlClient.SqlClient>;
export function betterAuthMount<const TOptions extends BetterAuthOptions, E = never, R = never>(
	auth: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R>,
): Mounted<TOptions, E, R>;
export function betterAuthMount<const TOptions extends BetterAuthOptions, E = never, R = never>(
	auth: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R> = {},
) {
	return mountAuth(auth, mount);
}
