import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { schemaMigrations, tablesOfTheApp } from "#test/better-auth/schemaMigrations.ts";

const ROLE = { defaultValue: "member", required: true, type: "string" } as const;

schemaMigrations.it(
	"a saved auth migration needs only Effect and builds the same tables on a fresh database after the options changed",
	[],
	function* ({ declareUserFields, migrate, migratesFreshDatabase, savesAuthMigration, storedSchema }) {
		yield* savesAuthMigration("0001_auth");
		yield* migrate();
		const saved = yield* storedSchema();

		yield* declareUserFields({ role: ROLE });

		expect(saved.columns).toContainEqual({ column: "email", default: null, nullable: "NO", table: "user", type: "text" });
		expect(yield* migratesFreshDatabase()).toStrictEqual(saved);
	},
);

schemaMigrations.it(
	"the guard names a new field and another default role until the next saved migration adds them, also on a fresh database that runs them all at once",
	[],
	function* ({ checkSchema, declareUserFields, migrate, migratesFreshDatabase, savesAuthMigration, savesNotesMigration, storedSchema }) {
		yield* savesAuthMigration("0001_auth", "guest");
		yield* savesNotesMigration();
		yield* migrate();
		expect(yield* checkSchema("guest")).toBe("current");

		yield* declareUserFields({ nickname: { required: false, type: "string" } });

		expect(yield* checkSchema("member")).toBe(
			"The sign-in tables need a new migration, which `node src/server/main.ts auth-migration` writes:\ncolumn user.nickname\ncolumn user.role requires DEFAULT 'member'",
		);
		yield* savesAuthMigration("0003_members", "member");
		yield* migrate();
		yield* outcomes([
			["guard", () => checkSchema("member"), "current"],
			["fresh database", () => migratesFreshDatabase(), yield* storedSchema()],
		]);
	},
);

schemaMigrations.it(
	"the guard names every column whose type or nullability no longer matches the options",
	[],
	function* ({ checkSchema, declareUserFields, migrate, savesAuthMigration }) {
		yield* declareUserFields({
			age: { required: true, type: "string" },
			bio: { required: true, type: "string" },
			nickname: { required: false, type: "string" },
		});
		yield* savesAuthMigration("0001_auth");
		yield* migrate();
		expect(yield* checkSchema()).toBe("current");

		yield* declareUserFields({
			age: { required: true, type: "number" },
			bio: { required: false, type: "string" },
			nickname: { required: true, type: "string" },
		});

		expect(yield* checkSchema()).toBe(
			`The sign-in tables need a new migration, which \`node src/server/main.ts auth-migration\` writes:
column user.age requires type number (found text)
column user.bio requires DROP NOT NULL
column user.nickname requires NOT NULL`,
		);
	},
);

schemaMigrations.it(
	"a sign-in that starts before its migration has run logs the command that writes one",
	[],
	function* ({ declareUserFields, migrate, savesAuthMigration, signInLogs }) {
		yield* savesAuthMigration("0001_auth");
		yield* migrate();
		yield* declareUserFields({ nickname: { required: false, type: "string" } });

		expect(yield* signInLogs()).toStrictEqual([
			"Authentication provider failed",
			"Database schema mismatch Missing columns user.nickname help: Write a migration with `node src/server/main.ts auth-migration > src/server/migrations/<number>_auth.ts` and run it.",
		]);
	},
);

schemaMigrations.it(
	"the guard accepts the app's own tables with a column it does not know, and names the column and the table they lose",
	[tablesOfTheApp],
	function* ({ checkSchema, loses }) {
		expect(yield* checkSchema()).toBe("current");

		yield* loses('column "User"."emailVerified"');
		yield* loses('table "Verification"');

		expect(yield* checkSchema()).toMatch(
			/^The sign-in tables need a new migration, which `node src\/server\/main\.ts auth-migration` writes:\ntable Verification \([^\n]*\ncolumn User\.emailVerified$/u,
		);
	},
);
