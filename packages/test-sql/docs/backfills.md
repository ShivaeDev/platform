# Backfills

For someone who tests a migration that moves existing rows. A backfill proves nothing on an empty table, so the story stops before it, writes rows in the old schema and then goes on.

`migrationSteps` runs the application's migrations up to a name. Here `002_backfill_emails` copies each contact's address into a table of its own, and `003_drop_email` drops the old column:

```ts
import { migrationSteps } from "@shivaedev/test-sql/server/migrationSteps.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { appMigrations } from "./migrations.ts";

const migrationLayer = makePostgresTestLayer({
	url,
	migrations: appMigrations,
	prepare: false,
});

const { effectApp: migrationTest } = makeEffectIt({
	layer: migrationLayer,
	clock: "live",
	around: withIsolatedDatabase,
	makeHarness: () => migrationSteps(appMigrations),
});

migrationTest("preserves contact emails in the new table", function* (steps) {
	yield* steps.migrateTo("001_create_contacts");
	const sql = yield* SqlClient.SqlClient;
	yield* sql`insert into contacts (id, email) values (1, 'alice@example.test')`;
	yield* steps.migrateToLatest;
	expect(yield* sql`select contact_id, address from emails`).toStrictEqual([{ contact_id: 1, address: "alice@example.test" }]);
});
```

- `prepare: false` leaves the database empty until the first step.
- `migrateTo` takes the migration's file name without its extension, or its number.
- `migrateToLatest` applies the rest and finishes as a deployment does, with the schema's current components and the release record. `migrateTo` does neither, even for the last migration.
- A name that does not exist, a step backwards and a step inside a transaction fail with `MigrationError`.

In a story kit, use the same Layer with `around: withIsolatedDatabase`, acquire `migrationSteps(appMigrations)` in `create`, let traits call `migrateTo` and write the old rows, and give the rest to a verb.
