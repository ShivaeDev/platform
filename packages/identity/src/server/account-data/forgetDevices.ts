import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";

// A script without the host's repositories knows no devices, and its new password still counts.
export const forgetDevices = Effect.fn("Identity.forgetDevices")(function* (userId: string) {
	const sql = yield* SqlClient.SqlClient;
	const owned = yield* (yield* RepositoryModels).owned;
	for (const { owner, table } of owned.filter((model) => model.owner.device)) {
		yield* sql`delete from ${sql(table)} where ${sql(owner.field)} = ${userId}`;
	}
});
