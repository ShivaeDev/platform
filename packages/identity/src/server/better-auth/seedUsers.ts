import { Effect } from "effect";
import { asUser } from "#server/asUser.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import type { DeclaredOptions, RoleAuthDeclaration } from "#server/better-auth/define.ts";
import type { SeedOptions } from "#server/better-auth/SeedOptions.ts";
import { UserProvisioning } from "#server/UserProvisioning.ts";

export const seedUsers = Effect.fn("Identity.seedUsers")(function* <TRole extends string, E, R, TCodes extends true | undefined>(
	auth: RoleAuthDeclaration<TRole, DeclaredOptions, TCodes>,
	seed: SeedOptions<TRole, E, R, TCodes>,
) {
	const provisioning = yield* UserProvisioning;
	for (const persona of seed.users) {
		const user = yield* provisioning.findOrCreateUser(persona);
		yield* assignRole(auth, user.id, persona.role);
		const access = yield* auth.roles.resolve(persona.role);
		yield* seed.run.pipe(asUser({ email: user.email, emailVerified: user.emailVerified, id: user.id, name: user.name, ...access }));
	}
});
