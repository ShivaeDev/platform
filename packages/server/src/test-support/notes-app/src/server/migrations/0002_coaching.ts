import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default SqlClient.SqlClient.use((sql) =>
	sql`create table coaching_notes (client text primary key, note text not null, diary text not null)`.pipe(
		Effect.andThen(sql`create table coaching_assignments (coach text not null, client text not null)`),
	),
);
