import { Config, Effect } from "effect";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { assertSeedDatabase } from "#server/better-auth/assertSeedDatabase.ts";
import type { RoleAuthDeclaration } from "#server/better-auth/define.ts";
import { mountedUserProvisioning } from "#server/better-auth/mountedUserProvisioning.ts";
import type { SeedOptions } from "#server/better-auth/SeedOptions.ts";
import { seedUsers } from "#server/better-auth/seedUsers.ts";

// The seed's run evaluates the application's own services, so its client carries the same name transforms as the application's client.
export function defineSeed<TRole extends string, E, R>(auth: RoleAuthDeclaration<TRole>, seed: SeedOptions<TRole, E, R>) {
	return Effect.gen(function* () {
		const url = yield* Config.Redacted("DATABASE_URL");
		yield* assertSeedDatabase(url);
		return yield* seedUsers(auth, seed).pipe(Effect.provide(mountedUserProvisioning(auth)), Effect.provide(postgresLayer(url, clientOptions({}))));
	}).pipe(Effect.scoped);
}
