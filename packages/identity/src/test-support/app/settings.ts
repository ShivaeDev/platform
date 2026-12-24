import { type Effect, Layer } from "effect";
import type { SqlClient } from "effect/sql";
import type { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
import type { Guests } from "#server/better-auth/guestOptions.ts";
import type { BetterAuthMountOptions } from "#server/better-auth/mount.ts";
import type { SignInProvider } from "#server/better-auth/providerKeys.ts";
import type { SessionShape } from "#server/session.ts";
import { ANDROID_ORIGIN, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { type AppOptions, DEFAULT_ROLE } from "#test/app/database.ts";
import type { Membership } from "#test/app/membership.ts";
import { Roles } from "#test/app/roles.ts";

type SeedFailure = Effect.Error<ReturnType<typeof accountRoleSeed>>;

export interface AppSettings {
	readonly base: AppOptions;
	dayStart: number | undefined;
	defaultRole: string;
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
		"account" | "advanced" | "baseURL" | "databaseHooks" | "emailAndPassword" | "emailVerification" | "onAPIError" | "rateLimit" | "user"
	> & { readonly session?: { readonly updateAge?: number } };
	providers: readonly SignInProvider[] | undefined;
	roles: typeof Roles | undefined;
	siblingOrigins: readonly string[] | undefined;
	user: (user: SessionShape["user"]) => SessionShape["user"];
}

export function appSettings(base: AppOptions): AppSettings {
	return {
		base,
		dayStart: undefined,
		defaultRole: DEFAULT_ROLE,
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
		siblingOrigins: undefined,
		user: (user) => user,
	};
}
