import type { BetterAuthOptions } from "better-auth";
import type { Effect, Layer } from "effect";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import type { Store } from "@shivaedev/rate-limit/Store.ts";
import type { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import type { BetterAuthMountOptions } from "#server/better-auth/mount.ts";
import type { SessionShape } from "#server/session.ts";
import { ANDROID_ORIGIN, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { type AppOptions, DEFAULT_ROLE } from "#test/app/database.ts";
import type { Membership } from "#test/app/membership.ts";
import type { ProjectHandOver } from "#test/app/ProjectHandOver.ts";
import { Roles } from "#test/app/roles.ts";

type SeedFailure = Effect.Error<ReturnType<typeof accountRoleSeed>>;

export interface AppSettings {
	readonly base: AppOptions;
	dayStart: number | undefined;
	defaultRole: string;
	// The mount and the host read this one environment at request time too, so a story changes it while the app runs.
	readonly env: Record<string, string | undefined>;
	handOver: Layer.Layer<ProjectHandOver, never, SqlClient.SqlClient> | undefined;
	maxBodySize: number | undefined;
	members: readonly string[];
	missingOrigin: "allow" | "reject";
	mount: BetterAuthMountOptions<string | SeedFailure, Membership | SqlClient.SqlClient>;
	nativeOrigins: readonly string[] | undefined;
	options: Pick<
		BetterAuthOptions,
		"account" | "advanced" | "baseURL" | "databaseHooks" | "emailAndPassword" | "emailVerification" | "onAPIError" | "rateLimit" | "user"
	> & { readonly session?: { readonly updateAge: number } };
	roles: typeof Roles | undefined;
	siblingOrigins: readonly string[] | undefined;
	store: Layer.Layer<Store, never, Reactivity | SqlClient.SqlClient>;
	user: (user: SessionShape["user"]) => SessionShape["user"];
}

export function appSettings(base: AppOptions): AppSettings {
	return {
		base,
		dayStart: undefined,
		defaultRole: DEFAULT_ROLE,
		// A story signs in more callers from one address than the default limit lets through.
		env: { "AUTH_RATE_LIMIT_ENABLED": "false", "BETTER_AUTH_SECRET": "story-auth-secret-with-at-least-32-characters" },
		handOver: undefined,
		maxBodySize: undefined,
		members: [],
		missingOrigin: "allow",
		mount: {},
		nativeOrigins: [NATIVE_ORIGIN, ANDROID_ORIGIN],
		options: {},
		roles: Roles,
		siblingOrigins: undefined,
		store: memoryStore,
		user: (user) => user,
	};
}
