import type { BetterAuthOptions } from "better-auth";
import { Effect, Layer, type Scope } from "effect";
import { SqlClient } from "effect/sql";
import { forgetDevices } from "#server/account-data/forgetDevices.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { accountPreferenceOptions } from "#server/better-auth/adapters/accountPreferenceOptions.ts";
import type { AccountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { acquireAuth } from "#server/better-auth/adapters/acquire.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { effectHookOptions } from "#server/better-auth/adapters/effectHookOptions.ts";
import { emailOptions } from "#server/better-auth/adapters/emailOptions.ts";
import { endAccessOnNewPassword } from "#server/better-auth/adapters/endAccessOnNewPassword.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import { mountedSessions } from "#server/better-auth/adapters/mountedSessions.ts";
import type { GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";
import { providerOptions } from "#server/better-auth/adapters/providerOptions.ts";
import { rateLimitStorage } from "#server/better-auth/adapters/rateLimitStorage.ts";
import { revokeUnadmitted } from "#server/better-auth/adapters/revokeUnadmitted.ts";
import { roleSeedOptions } from "#server/better-auth/adapters/roleSeedOptions.ts";
import { signInPolicyOptions } from "#server/better-auth/adapters/signInPolicyOptions.ts";
import { withHardening } from "#server/better-auth/adapters/withHardening.ts";
import { withBearerSessions } from "#server/better-auth/bearerSessions.ts";
import { changeHooks } from "#server/better-auth/changeHooks.ts";
import { endCopyLinks } from "#server/better-auth/copyLinks.ts";
import { copyRoute } from "#server/better-auth/copyRoute.ts";
import type { BetterAuthDatabaseHooks } from "#server/better-auth/databaseHooks.ts";
import type { AuthDeclaration } from "#server/better-auth/define.ts";
import type { BetterAuthEmails } from "#server/better-auth/emails.ts";
import { guestHooks, type PrepareGuest } from "#server/better-auth/guestHooks.ts";
import { mountedAccountDeletion } from "#server/better-auth/mountedAccountDeletion.ts";
import { AuthRouteHandler, mountRoutes } from "#server/better-auth/mountRoutes.ts";
import { mountSettings } from "#server/better-auth/mountSettings.ts";
import { providerKeys } from "#server/better-auth/providerKeys.ts";
import { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import { type PolicyStorage, type SignInPolicy, signInGate } from "#server/better-auth/signInGate.ts";
import { storedRoleOptions } from "#server/better-auth/storedRoleOptions.ts";
import { tables } from "#server/better-auth/tables.ts";
import { UndeclaredDefaultRole } from "#server/better-auth/UndeclaredDefaultRole.ts";
import { declaredNativeOrigins } from "#server/NativeOrigins.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { TrustedOriginsOptions } from "#server/trustedOrigins.ts";

const GUESTS_PER_ADDRESS = { max: 5, window: 3600 };
// Adding a provider checks the password, so it gets the budget that Better Auth gives its own password checks.
const PASSWORD_CHECKS = { max: 3, window: 10 };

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
	if (declaration.roles !== undefined) {
		const { defaultRole } = declaration;
		yield* declaration.roles.resolve(defaultRole).pipe(Effect.mapError(() => new UndeclaredDefaultRole({ role: defaultRole })));
	}
	const nativeOrigins = yield* declaredNativeOrigins(declaration.nativeOrigins);
	const options = providerOptions({ ...declaration.options, database: yield* betterAuthDatabase() }, yield* providerKeys(declaration.providers));
	const { authOptions, origin } = yield* mountSettings(options, mount.origin, nativeOrigins);
	if (mount.signIn !== undefined) {
		yield* mount.signIn.accounts;
	}
	const gate = mount.signIn === undefined ? undefined : signInGate(mount.signIn);
	const runtime = yield* hookRuntime<R>();
	const preferences =
		mount.accountPreferences === true ? yield* accountPreferenceOptions(options).pipe(Effect.provide(accountPreferencesStore)) : options;
	const sql = yield* SqlClient.SqlClient;
	const authTables = tables(declaration.options);
	const reset = endAccessOnNewPassword(preferences, {
		forgetAccess: (userId, signal): Promise<void> =>
			runtime.runHook(
				() =>
					Effect.andThen(endCopyLinks(authTables, userId), forgetDevices(userId)).pipe(Effect.provideService(SqlClient.SqlClient, sql), Effect.orDie),
				signal,
			),
		storage: (): Promise<GrantStorage> => auth.$context,
	});
	const announced = effectHookOptions(yield* emailOptions(reset, mount.emails, runtime), changeHooks, runtime);
	const welcoming = effectHookOptions(announced, guestHooks(declaration, mount.prepareGuest), runtime);
	const hooked = effectHookOptions(welcoming, mount.databaseHooks, runtime);
	const configured = declaration.roles === undefined ? hooked : storedRoleOptions(hooked, declaration);
	const gated = signInPolicyOptions(configured, gate, (): Promise<PolicyStorage> => auth.$context, runtime);
	const seed = mount.roleSeed === undefined ? undefined : yield* mount.roleSeed;
	const seeded = roleSeedOptions(gated, seed, runtime);
	const auth = yield* acquireAuth({
		...withHardening(withBearerSessions(seeded, nativeOrigins !== undefined)),
		...authOptions,
		rateLimit: {
			...options.rateLimit,
			customRules: { "/link-social": PASSWORD_CHECKS, "/sign-in/anonymous": GUESTS_PER_ADDRESS, ...options.rateLimit?.customRules },
			customStorage: yield* rateLimitStorage,
			enabled: true,
		},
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
	const sessions = {
		...mountedSessions(auth, gate, nativeOrigins !== undefined, declaration.roles),
		accountDeletion: mountedAccountDeletion(declaration),
		authTables,
		nativeOrigins,
		origin,
		signInProviders: (yield* fromStorage(() => auth.$context)).socialProviders.map(({ id, name }) => ({ id, name })),
	};
	return {
		admitsUser,
		auth,
		revokeUnadmitted: revoke,
		routes: Layer.merge(authRoutes, copyRoute(declaration, sql)),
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
