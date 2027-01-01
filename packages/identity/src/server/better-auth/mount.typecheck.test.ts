import type { Effect } from "effect";
import { expectTypeOf } from "vitest";
import { type DeclaredOptions, defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { Roles } from "#test/app/roles.ts";

// @ts-expect-error The secret reaches the mount only through BETTER_AUTH_SECRET.
export const declared = defineAuth({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

// @ts-expect-error The secret reaches the mount only through BETTER_AUTH_SECRET.
export const inline = betterAuthMount({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

// @ts-expect-error Better Auth's trusted origins come from the mount's browser origin policy.
export const declaredOrigins = defineAuth({ options: { trustedOrigins: ["https://app.example.test"] } });

// @ts-expect-error Better Auth's trusted origins come from the mount's browser origin policy.
export const inlineOrigins = betterAuthMount({ options: { trustedOrigins: ["https://app.example.test"] } });

// @ts-expect-error Every client reaches auth at /api/auth.
export const movedPath = defineAuth({ options: { basePath: "/auth" } });

// @ts-expect-error Sessions live in the application's PostgreSQL alone.
export const secondStore = defineAuth({ options: { secondaryStorage: { delete: () => undefined, get: () => null, set: () => undefined } } });

// @ts-expect-error Auth lives in the database that SqlClient is connected to.
export const ownDatabase = defineAuth({ options: { database: undefined } });

// @ts-expect-error A new password ends every session, since a thief may hold one.
export const keptSessions = defineAuth({ options: { emailAndPassword: { enabled: true, revokeSessionsOnPasswordReset: false } } });

// @ts-expect-error An address changes only through the link that was sent to it.
export const unprovenAddress = defineAuth({ options: { user: { changeEmail: { enabled: true, updateEmailWithoutVerification: true } } } });

// @ts-expect-error A cached session would outlive its revocation.
export const cachedSessions = defineAuth({ options: { session: { cookieCache: { enabled: false } } } });

// @ts-expect-error Every app keeps a person signed in for 90 days.
export const shortSessions = defineAuth({ options: { session: { expiresIn: 3600 } } });

// @ts-expect-error A predicate would admit origins Better Auth never hears of, so the mount takes the allow list it shares.
export const predicateOrigins = betterAuthMount({ options: {} }, { origin: () => true });

export function appAuth<const TOptions extends DeclaredOptions>(options: TOptions) {
	return betterAuthMount(defineAuth({ options }));
}

const AppAuth = defineAuth({ options: { emailAndPassword: { enabled: true } } });

// An app that mounts its declared options with a host setting spreads them, as Both's web host does.
export const spreadMount = betterAuthMount(defineAuth({ options: { ...AppAuth.options, appName: "Tally" } }));
expectTypeOf<keyof typeof AppAuth.options>().toEqualTypeOf<"emailAndPassword">();
expectTypeOf<Effect.Success<typeof spreadMount>["auth"]["options"]["appName"]>().toEqualTypeOf<"Tally">();

// @ts-expect-error A new account starts with a role that the app has, spelt as it is there.
defineAuth({ defaultRole: "Member", options: {}, roles: Roles });
const RoleAuth = defineAuth({ defaultRole: "member", options: { emailAndPassword: { enabled: true } }, roles: Roles });

export const roleSpreadMount = betterAuthMount(
	defineAuth({ defaultRole: "member", options: { ...RoleAuth.options, appName: "Tally" }, roles: Roles }),
);
expectTypeOf<keyof typeof RoleAuth.options>().toEqualTypeOf<"emailAndPassword">();
expectTypeOf<Effect.Success<typeof roleSpreadMount>["auth"]["options"]["appName"]>().toEqualTypeOf<"Tally">();
