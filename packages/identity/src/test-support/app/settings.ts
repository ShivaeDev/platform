import { type Effect, Layer } from "effect";
import type { SqlClient } from "effect/sql";
import type { TimeOfDay } from "#accountDays.ts";
import type { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
import type { Guests } from "#server/better-auth/guestOptions.ts";
import type { BetterAuthMountOptions } from "#server/better-auth/mount.ts";
import type { SignInProvider } from "#server/better-auth/providerKeys.ts";
import type { Session } from "#server/session.ts";
import type { AppOptions } from "#test/app/database.ts";
import type { Membership } from "#test/app/membership.ts";
import { Roles } from "#test/app/roles.ts";

export const NATIVE_ORIGIN = "capacitor://localhost";
export const ANDROID_ORIGIN = "https://localhost";

type SeedFailure = Effect.Error<ReturnType<typeof accountRoleSeed>>;

export interface AppSettings {
	readonly base: AppOptions;
	codes: true | undefined;
	dayStart: TimeOfDay | undefined;
	// The mount and the host read this one environment at request time too, so a story changes it while the app runs.
	readonly env: Record<string, string | undefined>;
	guests: Guests<typeof Roles.Role.Type> | undefined;
	handOvers: Layer.Layer<never, never, SqlClient.SqlClient>;
	maxBodySize: number | undefined;
	members: readonly string[];
	missingOrigin: "allow" | "reject";
	mount: BetterAuthMountOptions<string | SeedFailure, Membership | SqlClient.SqlClient>;
	nativeOrigins: readonly string[] | undefined;
	options: Pick<
		DeclaredOptions,
		"account" | "advanced" | "baseURL" | "databaseHooks" | "emailAndPassword" | "emailVerification" | "onAPIError" | "plugins" | "rateLimit" | "user"
	> & { readonly session?: { readonly updateAge?: number } };
	providers: readonly SignInProvider[] | undefined;
	roles: typeof Roles | undefined;
	session: (session: Session) => Session;
	siblingOrigins: readonly string[] | undefined;
	signUp: false | undefined;
}

export type SettingsChange = Partial<Omit<AppSettings, "base" | "env">> & { readonly env?: AppSettings["env"] };

// An app that already has mount or auth options keeps them beside the new ones.
export function changeSettings(settings: AppSettings, { env, mount, options, ...rest }: SettingsChange) {
	Object.assign(settings, rest);
	Object.assign(settings.env, env);
	settings.mount = { ...settings.mount, ...mount };
	settings.options = { ...settings.options, ...options };
}

export function appSettings(base: AppOptions): AppSettings {
	return {
		base,
		codes: undefined,
		dayStart: undefined,
		env: { "BETTER_AUTH_SECRET": "story-auth-secret-with-at-least-32-characters" },
		guests: undefined,
		handOvers: Layer.empty,
		maxBodySize: undefined,
		members: [],
		missingOrigin: "allow",
		mount: {},
		nativeOrigins: [NATIVE_ORIGIN, ANDROID_ORIGIN],
		options: {},
		providers: undefined,
		roles: Roles,
		session: (session) => session,
		siblingOrigins: undefined,
		signUp: undefined,
	};
}
