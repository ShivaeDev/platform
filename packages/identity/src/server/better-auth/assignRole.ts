import { Effect, Option, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient, SqlSchema } from "effect/sql";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { AuthUnavailable, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { AssignRoles } from "#roles.ts";
import type { RoleTables } from "#server/better-auth/define.ts";
import { assignerRoles, guardLastAssigner } from "#server/better-auth/guardLastAssigner.ts";
import { lockUserRoles } from "#server/better-auth/lockUserRoles.ts";
import { tables } from "#server/better-auth/tables.ts";
import { roleKeys, userKeys } from "#users.ts";

function unavailable() {
	return new AuthUnavailable({ message: "Could not access app users" });
}

export const assignRole = Effect.fn("Identity.assignRole")(function* <TRole extends string>(
	auth: RoleTables<TRole>,
	userId: string,
	role: NoInfer<TRole>,
) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { user } = tables(auth.options);
	const existing = yield* Effect.serviceOption(Reactivity.Reactivity);
	const reactivity = Option.isSome(existing) ? existing.value : yield* Reactivity.make;
	return yield* Effect.gen(function* () {
		yield* lockUserRoles;
		const readTarget = SqlSchema.findOneOption({
			execute: (id) => sql`select id, ${sql(user.role)} as role from ${sql(user.table)} where id = ${id} for update`,
			Request: Schema.String,
			Result: Schema.Struct({ id: Schema.String, role: Schema.NullOr(Schema.String) }),
		});
		const target = yield* readTarget(userId).pipe(Effect.mapError(unavailable));
		if (Option.isNone(target)) {
			return yield* Effect.fail(new NotFound({ message: "This user no longer exists." }));
		}
		if (target.value.role === role) {
			return false;
		}
		if (!hasPermission(auth.roles.grants(role), AssignRoles)) {
			yield* guardLastAssigner(auth.options, assignerRoles(auth.roles), userId, target.value.role);
		}
		yield* sql`update ${sql(user.table)} set ${sql(user.role)} = ${role}, ${sql(user.updatedAt)} = now() where id = ${userId}`;
		yield* invalidateOnCommit(invalidationKeys([userKeys.item(userId), roleKeys.item(userId)]));
		return true;
	}).pipe(transact({ onSqlError: unavailable }), Effect.provideService(Reactivity.Reactivity, reactivity));
});
