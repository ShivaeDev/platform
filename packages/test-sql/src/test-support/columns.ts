import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { tableColumns } from "#server/tableColumns.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";

export const columns = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => Effect.void,
	layer: makePostgresTestLayer(clientOptions({ initialize: () => Effect.void, prepare: false, url: adminUrl }, { snakeCase: true })),
	name: "table columns",
	runIf: testDatabase,
	stages: ["table"],
	verbs: (_engine, story) => ({
		dropColumn: () => {
			story.tell("the removed column is dropped from items");
			return Effect.flatMap(SqlClient.SqlClient, (sql) => sql`alter table items drop column removed`);
		},
		readColumns: () => {
			story.tell("the story reads the columns of items");
			return tableColumns("items");
		},
	}),
});

export const itemsTable = columns.trait("table", "the items table has a price, an id and a column nobody needs", () =>
	Effect.flatMap(SqlClient.SqlClient, (sql) => Effect.asVoid(sql`create table items (unit_price numeric(10,2), removed boolean, id integer)`)),
);
