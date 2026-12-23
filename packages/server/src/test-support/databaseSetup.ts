import { randomUUID } from "node:crypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { PgClient } from "@effect/sql-pg";
import { ConfigProvider, Context, Effect, Layer, Redacted, Stdio } from "effect";
import { TestConsole } from "effect/testing";
import { LOCAL_SERVER, sql } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { setupDatabases } from "#setupDatabases.ts";

export const testDatabase = postgresTestUrl("TEST_DATABASE_URL");

export const databaseSetup = storyKit({
	clock: "test",
	create: () => {
		const unique = randomUUID().replaceAll("-", "");
		const env: Record<string, string> = {
			"DATABASE_URL": `${LOCAL_SERVER}/local_${unique}`,
			"TEST_DATABASE_URL": `${LOCAL_SERVER}/specs_${unique}`,
		};
		return Effect.succeed({ env, unique });
	},
	layer: NodeServices.layer,
	name: "database setup",
	stages: [],
	verbs: (state, story) => {
		const cleanup = Effect.gen(function* () {
			for (const value of Object.values(state.env)) {
				yield* sql(`${LOCAL_SERVER}/postgres`, `DROP DATABASE IF EXISTS "${new URL(value).pathname.slice(1)}"`);
			}
		});
		function run(args: readonly string[], env = state.env) {
			return setupDatabases().pipe(
				Effect.provide(Stdio.layerTest({ args: Effect.succeed(args) })),
				Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { ...env } }))),
			);
		}
		function refusal(env: Readonly<Record<string, string>>) {
			return Effect.map(Effect.flip(run(["--fresh"], env)), ({ message }) => message.replaceAll(state.unique, "<unique>"));
		}
		const tables = Effect.forEach(Object.entries(state.env), ([setting, url]) =>
			Effect.map(sql(url, "SELECT string_agg(relname, ',') FROM pg_stat_user_tables"), (names) => [setting, names]),
		).pipe(Effect.map(Object.fromEntries));
		return {
			appRuns: Effect.fn("DatabaseSetup.appRuns")(function* () {
				story.tell("the app runs on the development database");
				const pool = yield* Layer.build(PgClient.layer({ url: Redacted.make(state.env.DATABASE_URL ?? "") }));
				yield* Context.get(pool, PgClient.PgClient)`SELECT 1`;
			}),
			connectedDatabases: () =>
				Effect.forEach(Object.entries(state.env), ([setting, url]) =>
					Effect.map(sql(url, "SELECT current_database()"), (name) => [setting, name.replace(state.unique, "<unique>")]),
				).pipe(Effect.map(Object.fromEntries)),
			emptiesDatabase: () => {
				story.tell("the developer runs pnpm db:setup --fresh");
				return run(["--fresh"]);
			},
			emptiesDatabaseInUse: () => {
				story.tell("the developer runs pnpm db:setup --fresh while the app runs");
				return refusal(state.env);
			},
			emptiesDatabaseWith: (setting: "DATABASE_URL" | "TEST_DATABASE_URL", host: string) => {
				story.tell(`the developer runs pnpm db:setup --fresh with a ${setting} on ${host}`);
				const url = new URL(state.env[setting] ?? "");
				url.hostname = host;
				return refusal({ ...state.env, [setting]: url.toString() });
			},
			prepareDatabases: () => {
				story.tell("the application prepares the databases named in DATABASE_URL and TEST_DATABASE_URL");
				return Effect.acquireRelease(run([]), () => cleanup.pipe(Effect.orDie));
			},
			printed: () => Effect.map(TestConsole.logLines, (lines) => lines.map((line) => String(line).replaceAll(state.unique, "<unique>"))),
			savesNotes: () => {
				story.tell("both databases have a table with notes");
				return Effect.forEach(Object.values(state.env), (url) => sql(url, "CREATE TABLE notes (title text)"), { discard: true });
			},
			tables: () => tables,
		};
	},
});
