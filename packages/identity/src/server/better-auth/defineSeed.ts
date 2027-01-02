import { Config, ConfigProvider, Effect } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import type { DeclaredOptions, RoleAuthDeclaration } from "#server/better-auth/define.ts";
import { isLocalDatabase } from "#server/better-auth/isLocalDatabase.ts";
import { mountedUserProvisioning } from "#server/better-auth/mountedUserProvisioning.ts";
import { NonLocalSeedDatabase } from "#server/better-auth/NonLocalSeedDatabase.ts";
import type { SeedOptions } from "#server/better-auth/SeedOptions.ts";
import { seedUsers } from "#server/better-auth/seedUsers.ts";

// A seed writes only to a local database, so it may default what a deployment must be told, such as PUBLIC_URL.
const development = ConfigProvider.fromUnknown({ "NODE_ENV": "development" });

export function defineSeed<TRole extends string, E, R, TCodes extends true | undefined>(
	auth: RoleAuthDeclaration<TRole, DeclaredOptions, TCodes>,
	seed: SeedOptions<TRole, E, R, NoInfer<TCodes>>,
) {
	return Effect.gen(function* () {
		const url = yield* Config.Redacted("DATABASE_URL");
		if (!isLocalDatabase(url)) {
			return yield* new NonLocalSeedDatabase();
		}
		return yield* seedUsers(auth, seed).pipe(Effect.provide(mountedUserProvisioning(auth)));
	}).pipe(Effect.scoped, Effect.provideService(ProcessConfigProvider, development));
}
