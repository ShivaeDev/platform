import type { BetterAuthOptions } from "better-auth";
import { Effect, Layer, type Scope } from "effect";
import type { SqlClient } from "effect/sql";
import type { Store } from "@shivaedev/rate-limit/Store.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { accountPreferenceOptions } from "#server/better-auth/adapters/accountPreferenceOptions.ts";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { acquireAuth } from "#server/better-auth/adapters/acquire.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { effectHookOptions } from "#server/better-auth/adapters/effectHookOptions.ts";
import { emailOptions } from "#server/better-auth/adapters/emailOptions.ts";
import { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import { mountedSessions } from "#server/better-auth/adapters/mountedSessions.ts";
import { passwordResetOptions } from "#server/better-auth/adapters/passwordResetOptions.ts";
import { rateLimitStorage } from "#server/better-auth/adapters/rateLimitStorage.ts";
import { revokeUnadmitted } from "#server/better-auth/adapters/revokeUnadmitted.ts";
import { roleSeedOptions } from "#server/better-auth/adapters/roleSeedOptions.ts";
import { fromStorage, type PolicyStorage, type SignInPolicy, signInGate } from "#server/better-auth/adapters/signInGate.ts";
import { signInPolicyOptions } from "#server/better-auth/adapters/signInPolicyOptions.ts";
import { withHardening } from "#server/better-auth/adapters/withHardening.ts";
import { withBearerSessions } from "#server/better-auth/bearerSessions.ts";
import { changeHooks } from "#server/better-auth/changeHooks.ts";
import type { BetterAuthDatabaseHooks } from "#server/better-auth/databaseHooks.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import type { BetterAuthEmails } from "#server/better-auth/emails.ts";
import { AuthRouteHandler, mountRoutes } from "#server/better-auth/mountRoutes.ts";
import { mountSettings } from "#server/better-auth/mountSettings.ts";
import type { BetterAuthPasswordReset } from "#server/better-auth/PasswordReset.ts";
import { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import { storedRoleOptions } from "#server/better-auth/storedRoleOptions.ts";
import { UndeclaredDefaultRole } from "#server/better-auth/UndeclaredDefaultRole.ts";
import { declaredNativeOrigins } from "#server/NativeOrigins.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { TrustedOriginsOptions } from "#server/trustedOrigins.ts";

export interface BetterAuthMountOptions<E = never, R = never> {
	readonly accountPreferences?: boolean;
	readonly databaseHooks?: BetterAuthDatabaseHooks<R> | undefined;
	readonly emails?: BetterAuthEmails<R> | undefined;
	readonly onPasswordReset?: BetterAuthPasswordReset<R> | undefined;
	readonly origin?: TrustedOriginsOptions | undefined;
	readonly roleSeed?: Effect.Effect<AccountRoleSeed<E>, E, R> | undefined;
	readonly signIn?: SignInPolicy | undefined;
}

type AuthDatabase<TOptions extends BetterAuthOptions> = TOptions extends { readonly database: object } ? never : SqlClient.SqlClient;

const mountAuth = Effect.fn("Identity.mountAuth")(function* <const TOptions extends BetterAuthOptions, E = never, R = never>(
	declaration: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R> = {},
) {
	if (declaration.roles !== undefined) {
		const { defaultRole } = declaration;
		yield* declaration.roles.resolve(defaultRole).pipe(Effect.mapError(() => new UndeclaredDefaultRole({ role: defaultRole })));
	}
	const nativeOrigins = yield* declaredNativeOrigins(declaration.nativeOrigins);
	const options =
		declaration.options.database === undefined ? { ...declaration.options, database: yield* betterAuthDatabase() } : declaration.options;
	const { authOptions, origin, rateLimitEnabled } = yield* mountSettings(options, mount.origin, nativeOrigins);
	if (mount.signIn !== undefined) {
		yield* mount.signIn.accounts;
	}
	const gate = mount.signIn === undefined ? undefined : signInGate(mount.signIn);
	const runtime = yield* hookRuntime<R>();
	const preferences =
		mount.accountPreferences === true ? yield* accountPreferenceOptions(options).pipe(Effect.provide(accountPreferencesStore)) : options;
	const reset = passwordResetOptions(preferences, mount.onPasswordReset, runtime);
	const announced = effectHookOptions(yield* emailOptions(reset, mount.emails, runtime), changeHooks, runtime);
	const hooked = effectHookOptions(announced, mount.databaseHooks, runtime);
	const configured = declaration.roles === undefined ? hooked : storedRoleOptions(hooked, declaration);
	const gated = signInPolicyOptions(configured, gate, (): Promise<PolicyStorage> => auth.$context, runtime);
	const seed = mount.roleSeed === undefined ? undefined : yield* mount.roleSeed;
	const seeded = roleSeedOptions(gated, seed, runtime);
	const base = { ...configured, databaseHooks: seeded.databaseHooks };
	const rateLimit = options.rateLimit;
	const customStorage = yield* rateLimitStorage;
	const { auth, profiles } = yield* acquireAuth({
		...withHardening(withBearerSessions(base, nativeOrigins !== undefined)),
		...authOptions,
		rateLimit: {
			...rateLimit,
			customStorage,
			enabled: rateLimitEnabled,
		},
		user: gated.user,
	});
	const authRoutes = mountRoutes.pipe(
		Layer.provide(
			Layer.succeed(AuthRouteHandler, {
				handle: authRouteHandler(auth, { nativeOrigins, roles: declaration.roles, runRequest: runtime.runRequest }),
			}),
		),
	);
	const admitsUser = Effect.fn("Identity.admitsUser")(function* (userId: string) {
		if (gate === undefined) {
			return true;
		}
		const storage = yield* fromStorage(() => auth.$context);
		return yield* gate.admitsUser(storage, userId).pipe(Effect.catch(providerFailure));
	});
	const revoke = revokeUnadmitted(gate, () => auth.$context);
	const sessions = { ...mountedSessions(auth, gate, nativeOrigins !== undefined, declaration.roles), nativeOrigins, origin };
	return { admitsUser, auth, profiles, revokeUnadmitted: revoke, routes: authRoutes, sessions };
});

type Mounted<TOptions extends BetterAuthOptions, E, R> = ReturnType<typeof mountAuth<TOptions, E, R>>;

export function betterAuthMount<const TOptions extends BetterAuthOptions, E = never, R = never>(
	auth: AuthDeclaration<TOptions>,
	mount?: BetterAuthMountOptions<E, R> & { readonly emails?: undefined },
): Effect.Effect<Effect.Success<Mounted<TOptions, E, R>>, Effect.Error<Mounted<TOptions, E, R>>, R | Scope.Scope | Store | AuthDatabase<TOptions>>;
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
