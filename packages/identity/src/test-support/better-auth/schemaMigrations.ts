import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import type { BetterAuthOptions } from "better-auth";
import { ConfigProvider, Effect, FileSystem, Predicate } from "effect";
import { SqlClient } from "effect/sql";
import * as MigratorFileSystem from "effect/sql/MigratorFileSystem";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { assertBetterAuthSchema } from "#server/better-auth/assertSchema.ts";
import type { DeclaredOptions } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { generateBetterAuthMigration } from "#server/better-auth/migrations/generate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

type UserFields = NonNullable<NonNullable<BetterAuthOptions["user"]>["additionalFields"]>;

const NOTES = `import { Effect } from "effect";
import { SqlClient } from "effect/sql";
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql\`create table notes (id text primary key, user_id text references "user" (id) on delete cascade)\`;
});`;

const storedSchema = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	return {
		columns: yield* sql<{ table: string; column: string; type: string; nullable: string; default: string | null }>`
			select table_name as "table", column_name as "column", data_type as type, is_nullable as nullable, column_default as "default"
			from information_schema.columns where table_schema = current_schema() and table_name not like '%migrations'
			order by table_name, ordinal_position`,
		constraints: yield* sql`
			select conrelid::regclass::text as "table", conname as name, pg_get_constraintdef(oid) as definition
			from pg_constraint where connamespace = current_schema()::regnamespace and conrelid::regclass::text not like '%migrations%'
			order by 1, 2`,
		indexes: yield* sql`
			select indexname as name, regexp_replace(indexdef, ' ON \\S+ ', ' ON ') as definition from pg_indexes
			where schemaname = current_schema() and tablename not like '%migrations' order by indexname`,
	};
});

export const schemaMigrations = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	*create() {
		const fs = yield* FileSystem.FileSystem.pipe(Effect.provide(NodeServices.layer));
		const directory = yield* fs.makeTempDirectoryScoped({ prefix: "auth-migrations-" });
		yield* fs.writeFileString(`${directory}/package.json`, '{"type":"module"}');
		yield* fs.makeDirectory(`${directory}/node_modules`);
		// The saved files find only Effect, as in an app that runs them long after it dropped Better Auth's migrator.
		yield* fs.symlink(fileURLToPath(new URL("../../../node_modules/effect", import.meta.url)), `${directory}/node_modules/effect`);
		const options: DeclaredOptions = { emailAndPassword: { enabled: true }, logger: { disabled: true } };
		function save(name: string, source: string) {
			return fs.writeFileString(`${directory}/${name}.ts`, source);
		}
		return { directory, options, save };
	},
	layer: postgres,
	name: "auth migrations",
	runIf: testDatabase,
	stages: ["schema"],
	verbs: (engine, story) => {
		const migrate = migratePostgres({
			loader: MigratorFileSystem.fromFileSystem(engine.directory).pipe(Effect.provide(NodeServices.layer)),
			lockTimeout: "2 seconds",
		});
		return {
			checkSchema: (defaultRole?: string) =>
				assertBetterAuthSchema({ defaultRole, options: engine.options }).pipe(
					Effect.as("current"),
					Effect.catchTag("BetterAuthSchemaDrift", (error) => Effect.succeed(error.message)),
				),
			declareUserFields: (fields: UserFields) =>
				Effect.sync(() => {
					story.tell(`the options declare the user fields ${JSON.stringify(fields)}`);
					engine.options = { ...engine.options, user: { additionalFields: fields } };
				}),
			loses: (what: 'column "User"."emailVerified"' | 'table "Verification"') => {
				story.tell(`the database loses ${what}`);
				return Effect.flatMap(SqlClient.SqlClient, (sql) =>
					what === 'table "Verification"' ? sql`drop table "Verification"` : sql`alter table "User" drop column "emailVerified"`,
				);
			},
			migrate: () => migrate,
			migratesFreshDatabase: () => withIsolatedDatabase(Effect.andThen(migrate, storedSchema)),
			savesAuthMigration: Effect.fnUntraced(function* (name: string, defaultRole?: string) {
				story.tell(`the app saves the auth migration ${name}`);
				yield* engine.save(name, yield* generateBetterAuthMigration({ defaultRole, options: engine.options }));
			}),
			savesNotesMigration: () => {
				story.tell("the app saves the migration 0002_notes, whose table references users");
				return engine.save("0002_notes", NOTES);
			},
			signInLogs: Effect.fnUntraced(function* () {
				story.tell("the sign-in starts on the database");
				const recorder = yield* logRecorder;
				yield* betterAuthMount({ options: engine.options }).pipe(
					Effect.ignore,
					Effect.provide([recorder.layer, ConfigProvider.layer(ConfigProvider.fromUnknown({ "BETTER_AUTH_SECRET": "s".repeat(32) }))]),
				);
				return recorder.logs
					.flatMap(({ message }) => message)
					.map((part) => (Predicate.hasProperty(part, "message") ? String(part.message).replaceAll(/\s+/gu, " ") : part));
			}),
			storedSchema: () => storedSchema,
		};
	},
});

export const tablesOfTheApp = schemaMigrations.trait(
	"schema",
	"the app's own tables are called User, Session, Account and Verification, and users have a column of the app",
	function* (engine) {
		const names = {
			account: { modelName: "Account" },
			session: { modelName: "Session" },
			user: { modelName: "User" },
			verification: { modelName: "Verification" },
		};
		engine.options = { ...engine.options, ...names };
		yield* migrateBetterAuth({ options: engine.options });
		const sql = yield* SqlClient.SqlClient;
		yield* sql`alter table "User" add column "applicationNote" text`;
	},
);
