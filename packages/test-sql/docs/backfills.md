# Backfills

A backfill proves nothing on an empty table, so the story stops before it, writes rows in the old schema and then goes on. This is for a migration that moves existing rows.

`migrationSteps` runs the application's migrations up to a name. Here `002_backfill_emails` copies each contact's address into a table of its own, and `003_drop_email` drops the old column:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { migrationSteps } from "@shivaedev/test-sql/server/migrationSteps.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { app } from "#server/app.ts";
import { postgres } from "#test-support/postgres.ts";

const deployments = storyKit({
	...postgres,
	around: (story) => withIsolatedDatabase(story, { template: "empty" }),
	*create() {
		const { migrations } = yield* app.modules;
		return { sql: yield* SqlClient.SqlClient, steps: yield* migrationSteps(migrations) };
	},
	name: "deployments",
	stages: ["old schema"],
	verbs: ({ sql, steps }, story) => ({
		addresses: () => sql`select contact_id, address from emails`,
		deploys: Effect.fn("Deployments.deploys")(function* () {
			story.tell("the new version is deployed");
			yield* steps.migrateToLatest;
		}),
	}),
});

function savedContact(id: number, email: string) {
	return deployments.trait("old schema", `contact ${id} was saved with ${email}`, function* ({ sql, steps }) {
		yield* steps.migrateTo("001_create_contacts");
		yield* sql`insert into contacts ${sql.insert({ email, id })}`;
	});
}
```

```ts
deployments.it("a contact keeps its address", [savedContact(1, "alice@example.test")], function* ({ addresses, deploys }) {
	yield* deploys();

	expect(yield* addresses()).toStrictEqual([{ address: "alice@example.test", contactId: 1 }]);
});
```

`migrateToLatest` applies the rest and finishes as a deployment does. `migrateTo` stops after the migration that you name by its file name, without the extension, and leaves out what a deployment does at its end, even for the last migration.
