import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { postgresFeature } from "#test/app-host/database.ts";
import { postgresHost } from "#test/app-host/story.ts";
import { collector } from "#test/app-host/telemetry.ts";

postgresHost.it(
	"a migrated host exports its server and SQL startup and request spans under the Server. and Sql. prefixes",
	[postgresFeature, collector()],
	function* ({ close, exportedSpanNamesWithPrefixes, greet }) {
		yield* greet("alice");

		yield* close();

		yield* outcomes([
			[
				"server and SQL spans",
				() => exportedSpanNamesWithPrefixes("Server.", "Sql."),
				[
					"Server.hostTransport",
					"Sql.advisoryXactLock",
					"Sql.applyPostgresSettings",
					"Sql.listenForChanges",
					"Sql.makePostgresClient",
					"Sql.migratePostgres",
					"Sql.postgresStream",
					"Sql.transact",
				],
			],
		]);
	},
);
