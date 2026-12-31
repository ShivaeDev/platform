import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appTestDatabase } from "#host/appTestDatabase.ts";
import { requireIndexes } from "#host/requireIndexes.ts";
import { app } from "#test/letters.ts";

export const ownedRows = storyKit({
	...appTestDatabase(app),
	create: () => Effect.succeed({}),
	name: "tables of an app",
	stages: ["schema"],
	verbs: (_, { tell }) => ({
		missingIndexes: () => {
			tell("the tests look for missing indexes");
			return requireIndexes().pipe(
				Effect.as("none"),
				Effect.catchTag("MissingIndexes", ({ message }) => Effect.succeed(message)),
			);
		},
	}),
});

export function table(statement: string) {
	return ownedRows.trait("schema", statement, () => SqlClient.SqlClient.use((sql) => sql.unsafe(statement)));
}
