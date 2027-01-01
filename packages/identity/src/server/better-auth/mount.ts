import type { BetterAuthOptions } from "better-auth";
import { Effect, Layer } from "effect";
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
import { type MisusedCodes, misusedCodes, type UnsentCodes } from "#server/better-auth/misusedCodes.ts";
import { mountedAccountDeletion } from "#server/better-auth/mountedAccountDeletion.ts";
import { mountRoutes } from "#server/better-auth/mountRoutes.ts";
import { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import type { SignInPolicy } from "#server/better-auth/signInGate.ts";
import { tables } from "#server/better-auth/tables.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { TrustedOriginsOptions } from "#server/trustedOrigins.ts";

export interface BetterAuthMountOptions<E = never, R = never> {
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
	yield* misusedCodes(declaration, mount);
	const { auth, gate, nativeOrigins, origin, runtime } = yield* betterAuthInstance(declaration, mount);
	const context = yield* fromStorage(() => auth.$context);
	const handler = authRouteHandler(auth, { nativeOrigins, roles: declaration.roles, runRequest: runtime.runRequest });
	const admitsUser = Effect.fn("Identity.admitsUser")((userId: string) =>
		gate === undefined ? Effect.succeed(true) : gate.admitsUser(userId).pipe(Effect.catch(providerFailure)),
	);
	const sessions = {
		...mountedSessions(auth, gate, nativeOrigins !== undefined, declaration.roles),
		accountDeletion: mountedAccountDeletion(declaration),
		authTables: tables(declaration.options),
		mailsCodes: declaration.codes !== undefined,
		nativeOrigins,
		origin,
		signInProviders: context.socialProviders.map(({ id, name }) => ({ id, name })),
	};
	return {
		admitsUser,
		auth,
		routes: Layer.merge(mountRoutes(handler, auth.api, context), copyRoute(declaration, yield* SqlClient.SqlClient)),
		sessions,
	};
});

type Mounted<TOptions extends BetterAuthOptions, E, R> = ReturnType<typeof mountAuth<TOptions, E, R>>;

type Unless<TWrong> = [TWrong] extends [never] ? unknown : TWrong;

// What is wrong comes first in the type of `auth`, so that the compiler begins with it.
export function betterAuthMount<
	const TOptions extends BetterAuthOptions,
	TCodes extends true | undefined = undefined,
	TGiven extends keyof BetterAuthMountOptions = never,
	E = never,
	R = never,
>(
	auth: Unless<MisusedCodes<TCodes, TOptions> | UnsentCodes<TCodes, TGiven>> & AuthDeclaration<TOptions> & { readonly codes?: TCodes },
	mount?: BetterAuthMountOptions<E, R> & Readonly<Partial<Record<TGiven, unknown>>>,
): Mounted<TOptions, E, R>;
export function betterAuthMount<const TOptions extends BetterAuthOptions, E = never, R = never>(
	auth: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R> = {},
) {
	return mountAuth(auth, mount);
}
