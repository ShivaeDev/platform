import type { BetterAuthOptions } from "better-auth";
import { bearer } from "better-auth/plugins/bearer";
import { Effect, Option } from "effect";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { accessEnds } from "#server/better-auth/accessEnds.ts";
import { accountChanges } from "#server/better-auth/adapters/accountChanges.ts";
import { accountPreferencePlugin } from "#server/better-auth/adapters/accountPreferencePlugin.ts";
import { acquireAuth } from "#server/better-auth/adapters/acquire.ts";
import { confirmNewAddress } from "#server/better-auth/adapters/confirmNewAddress.ts";
import { confirmWithPassword } from "#server/better-auth/adapters/confirmWithPassword.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { effectHooks } from "#server/better-auth/adapters/effectHooks.ts";
import { emailOptions, waitFor } from "#server/better-auth/adapters/emailOptions.ts";
import { endAccessOnNewPassword, endsAccess } from "#server/better-auth/adapters/endAccessOnNewPassword.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import { mailedCodes } from "#server/better-auth/adapters/mailedCodes.ts";
import { newAddressLimit } from "#server/better-auth/adapters/newAddressLimit.ts";
import type { GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";
import { phoneSignIn } from "#server/better-auth/adapters/phoneSignIn.ts";
import { providerOptions } from "#server/better-auth/adapters/providerOptions.ts";
import { refuseGuestOverMember } from "#server/better-auth/adapters/refuseGuestOverMember.ts";
import { roleSeedHooks } from "#server/better-auth/adapters/roleSeedHooks.ts";
import { signInPolicy } from "#server/better-auth/adapters/signInPolicy.ts";
import { changeHooks } from "#server/better-auth/changeHooks.ts";
import { databaseHooksPlugin } from "#server/better-auth/databaseHooksPlugin.ts";
import { type AuthDeclaration, storedRole } from "#server/better-auth/define.ts";
import { guestHooks } from "#server/better-auth/guestHooks.ts";
import { libraryLog } from "#server/better-auth/libraryLog.ts";
import type { BetterAuthMountOptions } from "#server/better-auth/mount.ts";
import { mountSettings } from "#server/better-auth/mountSettings.ts";
import { providerKeys } from "#server/better-auth/providerKeys.ts";
import { rateLimitOptions } from "#server/better-auth/rateLimitOptions.ts";
import { rememberVisitor } from "#server/better-auth/rememberVisitor.ts";
import { servedAddresses } from "#server/better-auth/servedAddresses.ts";
import { shortNames } from "#server/better-auth/shortNames.ts";
import { type PolicyStorage, signInGate } from "#server/better-auth/signInGate.ts";
import { storedRoleOptions } from "#server/better-auth/storedRoleOptions.ts";
import { tables } from "#server/better-auth/tables.ts";
import { withoutTokenHeader } from "#server/better-auth/withoutTokenHeader.ts";
import { declaredNativeOrigins } from "#server/NativeOrigins.ts";

export const betterAuthInstance = Effect.fnUntraced(function* <const TOptions extends BetterAuthOptions, E = never, R = never>(
	declaration: AuthDeclaration<TOptions>,
	mount: BetterAuthMountOptions<E, R>,
) {
	const nativeOrigins = yield* declaredNativeOrigins(declaration.nativeOrigins);
	const options = yield* providerOptions(
		{ ...declaration.options, database: yield* betterAuthDatabase() },
		yield* providerKeys(declaration.providers),
		declaration,
	);
	const { authOptions, origin } = yield* mountSettings(options, mount.origin, nativeOrigins);
	const runtime = yield* hookRuntime<R>();
	const storage = fromStorage((): Promise<PolicyStorage & GrantStorage> => auth.$context);
	const gate = mount.signIn && (yield* signInGate(mount.signIn, storage));
	const policy = gate && signInPolicy(gate, runtime, options.user?.validateUserInfo);
	const seed = mount.roleSeed && (yield* mount.roleSeed);
	const preferences = Option.getOrUndefined(yield* Effect.serviceOption(AccountPreferencesStore));
	const remember = preferences && (yield* rememberVisitor.pipe(Effect.provideService(AccountPreferencesStore, preferences)));
	const endAccess = endsAccess(accessEnds(declaration.options, storage), runtime);
	const newPassword = endAccessOnNewPassword(options.emailAndPassword, endAccess, () => auth.$context);
	const guarded: TOptions = {
		...options,
		databaseHooks: {},
		emailAndPassword: newPassword.emailAndPassword,
		plugins: [
			servedAddresses,
			...(options.plugins ?? []).map(withoutTokenHeader),
			...(remember === undefined ? [] : [yield* accountPreferencePlugin(remember)]),
			newPassword.plugin,
			...(nativeOrigins === undefined ? [] : [bearer({ requireSignature: true }), phoneSignIn(nativeOrigins)]),
			...(declaration.codes === undefined || mount.emails === undefined
				? []
				: [
						yield* mailedCodes({
							deliver: mount.emails.deliver,
							endAccess,
							names: tables(declaration.options),
							runHook: runtime.runHook,
							signUp: declaration.signUp !== false,
						}),
					]),
			accountChanges,
			confirmNewAddress,
			confirmWithPassword,
			refuseGuestOverMember,
			...(mount.emails === undefined ? [] : [yield* newAddressLimit(waitFor(mount.emails, "ApproveEmailChange"), runtime)]),
			// The mount's own checks come last, because a hook of the app may refuse a session or hand it to somebody else.
			databaseHooksPlugin("short-names", shortNames),
			databaseHooksPlugin("declared-hooks", options.databaseHooks),
			databaseHooksPlugin("announced-changes", effectHooks(runtime, changeHooks)),
			databaseHooksPlugin("guests", effectHooks(runtime, guestHooks(declaration, { prepare: mount.prepareGuest, remember }))),
			databaseHooksPlugin("app-hooks", effectHooks(runtime, mount.databaseHooks)),
			databaseHooksPlugin("sign-in-policy", policy?.hooks),
			databaseHooksPlugin("role-seed", seed && roleSeedHooks(seed, runtime)),
		],
		user: {
			...options.user,
			...(options.user?.changeEmail && { changeEmail: { ...options.user.changeEmail, updateEmailWithoutVerification: false } }),
			...(policy && { validateUserInfo: policy.validateUserInfo }),
		},
	};
	const auth = yield* acquireAuth({
		...storedRoleOptions(yield* emailOptions(guarded, mount.emails, runtime), storedRole(declaration)),
		...authOptions,
		logger: libraryLog(options.logger, runtime),
		// Whoever goes back to the provider and chooses twice ends on a page of the app, which sends on whoever is signed in.
		"onAPIError": { "errorURL": "/sign-in", ...options.onAPIError },
		rateLimit: yield* rateLimitOptions(options.rateLimit),
	});
	return { auth, gate, nativeOrigins, origin, runtime };
});
