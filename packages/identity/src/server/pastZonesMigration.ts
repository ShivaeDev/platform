import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export const pastZonesMigration = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`create table identity_past_zones (
		account text not null,
		until timestamptz not null,
		zone text not null,
		primary key (account, until)
	)`;
});
