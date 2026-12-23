import { Config, ConfigProvider, Effect } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import type { RoleAuthDeclaration } from "#server/better-auth/define.ts";
import { isLocalDatabase } from "#server/better-auth/isLocalDatabase.ts";
import { mountedUserProvisioning } from "#server/better-auth/mountedUserProvisioning.ts";
import { NonLocalSeedDatabase } from "#server/better-auth/NonLocalSeedDatabase.ts";
import type { SeedOptions } from "#server/better-auth/SeedOptions.ts";
import { seedUsers } from "#server/better-auth/seedUsers.ts";

// A seed writes only to a local database, so it may default what a deployment must be told, such as PUBLIC_URL.
const development = ConfigProvider.fromUnknown({ "NODE_ENV": "development" });

// The seed's run evaluates the application's own services, so its client carries the same name transforms as the application's client.
export function defineSeed<TRole extends string, E, R>(auth: RoleAuthDeclaration<TRole>, seed: SeedOptions<TRole, E, R>) {
	return Effect.gen(function* () {
		const url = yield* Config.Redacted("DATABASE_URL");
		if (!isLocalDatabase(url)) {
			return yield* new NonLocalSeedDatabase();
		}
		return yield* seedUsers(auth, seed).pipe(Effect.provide(mountedUserProvisioning(auth)), Effect.provide(postgresLayer(url, clientOptions({}))));
	}).pipe(Effect.scoped, Effect.provideService(ProcessConfigProvider, development));
}
