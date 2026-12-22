import { expect } from "vitest";
import { databaseEnvironment, postgresGate } from "#test/postgresGate.ts";

postgresGate.it(
	"CI refuses a PostgreSQL kit that has no database URL",
	[databaseEnvironment("ACME_BILLING_TEST_DATABASE_URL", "CI")],
	function* ({ collect }) {
		expect(yield* collect()).toContain(
			"PostgreSQL kit not run in CI: set ACME_BILLING_TEST_DATABASE_URL to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.",
		);
	},
);

postgresGate.it(
	"on a developer's machine a Platform kit finds its own database on the local server",
	[databaseEnvironment("PLATFORM_SQL_TEST_DATABASE_URL", "a developer's machine")],
	function* ({ collect }) {
		expect(JSON.parse(yield* collect())).toStrictEqual({
			configured: true,
			requirement: "set PLATFORM_SQL_TEST_DATABASE_URL to run it against PostgreSQL",
			url: "postgresql://postgres:postgres@127.0.0.1:55432/platform_test_sql",
		});
	},
);

postgresGate.it(
	"on a developer's machine another kit skips and names the variable to set",
	[databaseEnvironment("ACME_BILLING_TEST_DATABASE_URL", "a developer's machine")],
	function* ({ collect }) {
		expect(JSON.parse(yield* collect())).toStrictEqual({
			configured: false,
			requirement: "set ACME_BILLING_TEST_DATABASE_URL to run it against PostgreSQL",
		});
	},
);
