import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The running server still writes `notes.rubs` while this one starts, so that column stays for now. A half wiped note ends, so that nothing comes back.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table rubs (
		id integer generated always as identity primary key,
		creature_id integer not null references creatures (id) on delete cascade,
		key text not null,
		part text not null,
		points jsonb not null,
		size integer not null,
		began_at timestamptz not null,
		rubbed_at timestamptz not null,
		unique (creature_id, key)
	)`;
	yield* sql`create index rubs_by_time on rubs (rubbed_at)`;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where rubs <> '[]' and stage in ('live', 'swept')`;
});
