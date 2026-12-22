import { Config, Effect, Layer } from "effect";
import { accountRoleSeed } from "@shivaedev/identity/server/better-auth/adapters/accountRoleSeed.ts";
import { ProviderAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { Owner } from "#roles/Owner.ts";
import { AppAuth, AuthEmails } from "#server/AppAuth.ts";
import { authEmailRoutes } from "#server/authEmailRoutes.ts";

const ownerSeed = accountRoleSeed(AppAuth, Owner.name, Config.schema(ProviderAccounts, "AUTH_OWNER_ACCOUNTS").pipe(Config.withDefault([])));

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails, roleSeed: ownerSeed });
	return {
		assets: { root: "dist", spa: true },
		browserErrors: { includeUserId: true, log: true, requireSession: true },
		browserTraces: true,
		routes: Layer.merge(routes, authEmailRoutes),
		services: betterAuthUserDirectory(AppAuth),
		sessions: Layer.succeed(SessionPolicy, sessions),
	} satisfies WebOptions;
});
