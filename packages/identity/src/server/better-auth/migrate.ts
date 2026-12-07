import { Effect } from "effect";
import { sqlScript } from "@shivaedev/sql/sqlScript.ts";
import { betterAuthMigrationPlan } from "#server/better-auth/adapters/migrationPlan.ts";
import { type AuthSchemaDeclaration, storedRole } from "#server/better-auth/define.ts";

export const migrateBetterAuth = Effect.fn("Identity.migrateBetterAuth")(function* (auth: AuthSchemaDeclaration) {
	const plan = yield* betterAuthMigrationPlan(auth.options, storedRole(auth));
	yield* sqlScript(plan.ddl);
});
