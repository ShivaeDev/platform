import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, contactsWithEmail, migratedTo } from "#test/migrationStory.ts";

const OUTSIDE_TRANSACTION = "failed with BadState: Migration steps must run outside a wrapping transaction.";

app.it(
	"a backfill moves the rows that were there before it",
	[migratedTo("001_create_contacts"), contactsWithEmail],
	function* ({ appliedMigrations, emailAddresses, migrateToLatest }) {
		expect(yield* appliedMigrations()).toStrictEqual([1]);

		yield* migrateToLatest();

		yield* outcomes([
			["applied migrations", () => appliedMigrations(), [1, 2, 3]],
			[
				"email addresses",
				() => emailAddresses(),
				[
					{ address: "alice@example.test", contactId: 1 },
					{ address: "bob@example.test", contactId: 2 },
				],
			],
		]);
	},
);

app.it("migrating back is refused and changes nothing", [migratedTo("002_backfill_emails")], function* ({ appliedMigrations, migrateTo }) {
	yield* outcomes([
		["migrating back", () => migrateTo("001_create_contacts"), "failed with BadState: Cannot migrate to 1: later migrations are already applied."],
		["applied migrations", () => appliedMigrations(), [1, 2]],
	]);
});

app.it("a rollback test can neither prepare migration steps nor run them", [], function* ({ acquireStepsInRollbackTest, migrateInRollbackTest }) {
	yield* outcomes([
		["preparing steps", () => acquireStepsInRollbackTest(), OUTSIDE_TRANSACTION],
		["running steps", () => migrateInRollbackTest(), OUTSIDE_TRANSACTION],
	]);
});

app.it("a migration that the app does not have is refused by its name", [], function* ({ migrateTo, tables }) {
	yield* outcomes([
		["migrating to it", () => migrateTo("002_missing"), 'failed with BadState: Migration "002_missing" is not in the loader.'],
		["tables", () => tables(), []],
	]);
});

app.it(
	"the current schema's components and its release come only with the latest migration, not with the last step",
	[migratedTo("003_drop_email")],
	function* ({ migrateToLatest, recordedRelease, tables }) {
		yield* outcomes([
			["tables and views", () => tables(), ["BackfillMigrations", "contacts", "emails"]],
			["recorded release", () => recordedRelease(), "none"],
		]);

		yield* migrateToLatest();

		yield* outcomes([
			["tables and views", () => tables(), expect.arrayContaining(["contact_directory"])],
			["recorded release", () => recordedRelease(), "contacts-current"],
		]);
	},
);
