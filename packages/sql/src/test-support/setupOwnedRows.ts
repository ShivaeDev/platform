import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { makeRepository } from "#repository.ts";
import { OwnedRow } from "#test/versionModels.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

export const setupOwnedRows = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tableName = uniqueTable("owned_rows");
	yield* ownTable(sql, tableName, sql`id text primary key, "ownerId" text not null, name text not null, "lockVersion" integer not null`);
	return yield* makeRepository(OwnedRow, { idColumn: ["id", "ownerId"], spanPrefix: "OwnedRow", tableName, versionColumn: "lockVersion" });
});
