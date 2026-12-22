# Backfills

For someone who tests a migration that moves existing rows. A backfill proves nothing on an empty table, so the story stops before it, writes rows in the old schema and then goes on.

`migrationSteps` runs the application's migrations up to a name. Here `002_backfill_emails` copies each contact's address into a table of its own, and `003_drop_email` drops the old column:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { migrationSteps } from "@shivaedev/test-sql/server/migrationSteps.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { serverModules } from "#server/modules.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

const deployments = storyKit({
	name: "deployments",
	around: (story) => withIsolatedDatabase(story, { template: "empty" }),
	layer: postgres,
	runIf: testDatabase,
	stages: ["old schema"],
	*create() {
		const { migrations } = yield* serverModules;
		return { sql: yield* SqlClient.SqlClient, steps: yield* migrationSteps({ ...migrations, lockTimeout: "5 seconds" }) };
	},
	verbs: ({ sql, steps }, story) => ({
		addresses: () => sql`select contact_id, address from emails`,
		deploys: Effect.fn("Deployments.deploys")(function* () {
			story.tell("the new version is deployed");
			yield* steps.migrateToLatest;
		}),
	}),
});

const savedContact = (id: number, email: string) =>
	deployments.trait("old schema", `contact ${id} was saved with ${email}`, function* ({ sql, steps }) {
		yield* steps.migrateTo("001_create_contacts");
		yield* sql`insert into contacts ${sql.insert({ email, id })}`;
	});
```

```ts
deployments.it("a contact keeps its address", [savedContact(1, "alice@example.test")], function* ({ addresses, deploys }) {
	yield* deploys();

	expect(yield* addresses()).toStrictEqual([{ address: "alice@example.test", contactId: 1 }]);
});
```

- `migrateTo` takes the migration's file name without its extension, or its number.
- `migrateToLatest` applies the rest and finishes as a deployment does, with the schema's current components and the release record. `migrateTo` does neither, even for the last migration.
- A name that does not exist, a step backwards and a step inside a transaction fail with `MigrationError`.
