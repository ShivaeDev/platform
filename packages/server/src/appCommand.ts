import { Config, Console, Effect, Layer, Schema } from "effect";
import { foundWorker } from "@shivaedev/environment/adapters/foundWorker.ts";
import { localSettings } from "@shivaedev/environment/adapters/localSettings.ts";
import type { DefinedAuth, RoleAuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { LocalPostgresError } from "@shivaedev/local-postgres/server/LocalPostgresError.ts";
import type { AppDescription } from "#AppDescription.ts";
import { UnknownCommand } from "#UnknownCommand.ts";
import { unansweredSeed } from "#unansweredSeed.ts";
import type { WebOptions } from "#WebOptions.ts";
import { WrongSetting, wrongSetting } from "#WrongSetting.ts";
import type { WorkerDescription } from "#workerHost.ts";

export type DescribedApp = AppDescription & { readonly auth: DefinedAuth | RoleAuthDeclaration<string> };

interface AppParts {
	readonly admin?: string | undefined;
	readonly app: Effect.Effect<{ readonly app: DescribedApp }>;
	readonly seed: Effect.Effect<unknown, unknown, unknown> | undefined;
	readonly web: Effect.Effect<{ readonly web: Effect.Effect<WebOptions, unknown, unknown> }>;
}

// Each command loads only what it runs, so a migration and a worker start without the web server.
const setup = Effect.fnUntraced(function* (args: readonly string[]) {
	const { setupDatabases } = yield* Effect.promise(() => import("#setupDatabases.ts"));
	const { layer } = yield* Effect.promise(() => import("@effect/platform-node/NodeServices"));
	return yield* setupDatabases(args).pipe(
		Effect.catchTag(["LocalPostgresError", "PostgresCommandError"], ({ message }) => Effect.fail(new LocalPostgresError({ message }))),
		Effect.provide(layer),
	);
});

const start = Effect.fnUntraced(function* (app: AppDescription, web: AppParts["web"]) {
	if (app.jobs.runIn === "worker") {
		yield* Effect.sync(() => foundWorker.publish(undefined));
	}
	const options = yield* web;
	const { webHost } = yield* Effect.promise(() => import("#webHost.ts"));
	return yield* Layer.launch(webHost(app, options.web));
});

const worker = Effect.fnUntraced(function* (app: WorkerDescription) {
	const { workerHost } = yield* Effect.promise(() => import("#workerHost.ts"));
	return yield* Layer.launch(workerHost(app));
});

const migrate = Effect.fnUntraced(function* (app: AppDescription) {
	const { migrateApp } = yield* Effect.promise(() => import("#migrateApp.ts"));
	yield* migrateApp(app);
});

const migrateAndSeed = Effect.fnUntraced(function* (app: AppDescription, seed: Effect.Effect<unknown, unknown, unknown>) {
	const { migratedSeed } = yield* Effect.promise(() => import("#migratedSeed.ts"));
	yield* Effect.mapError(migratedSeed(app, seed), unansweredSeed);
});

const admin = Effect.fnUntraced(function* (auth: RoleAuthDeclaration<string>, role: string) {
	const { provisionAdmin } = yield* Effect.promise(() => import("@shivaedev/identity/server/better-auth/provisionAdmin.ts"));
	const { email } = yield* provisionAdmin(auth, role);
	yield* Effect.logInfo(`Administrator ready: ${email}`);
});

const authMigration = Effect.fnUntraced(function* (auth: DefinedAuth | RoleAuthDeclaration<string>) {
	const { generateBetterAuthMigration } = yield* Effect.promise(() => import("@shivaedev/identity/server/better-auth/migrations/generate.ts"));
	const { postgresLayer } = yield* Effect.promise(() => import("@shivaedev/sql/postgresLayer.ts"));
	const url = yield* Config.Redacted("DATABASE_URL");
	yield* Console.log(yield* generateBetterAuthMigration(auth).pipe(Effect.provide(postgresLayer(url)), Effect.scoped));
});

const commandsOf = Effect.fnUntraced(function* (parts: AppParts) {
	const { app } = yield* parts.app;
	const { admin: role, seed, web } = parts;
	const { auth, jobs } = app;
	return [
		{ does: "Run the web server", name: "start", run: start(app, web) },
		...(jobs.runIn === "worker" ? [{ does: "Run the jobs", name: "worker", run: worker({ ...app, jobs: { ...jobs, runIn: jobs.runIn } }) }] : []),
		{ does: "Apply the migrations", name: "migrate", run: migrate(app) },
		{ does: "Create the local databases, with --fresh an empty one", name: "setup", run: Effect.void },
		...(seed === undefined ? [] : [{ does: "Migrate and fill the local database", name: "seed", run: migrateAndSeed(app, seed) }]),
		...(role === undefined || auth.roles === undefined
			? []
			: [{ does: "Create the administrator that ADMIN_EMAIL and ADMIN_PASSWORD name", name: "admin", run: admin(auth, role) }]),
		{ does: "Print a migration for what the sign-in needs and the database lacks", name: "auth-migration", run: authMigration(auth) },
	];
});

export const appCommand = Effect.fnUntraced(function* (parts: AppParts, wanted: string | undefined, args: readonly string[]) {
	yield* localSettings;
	// The databases are prepared while the development server starts, also for an app that does not load yet.
	if (wanted === "setup") {
		return yield* setup(args).pipe(
			Effect.mapError(wrongSetting),
			Effect.catchIf(Schema.is(WrongSetting), ({ message }) =>
				Effect.fail(new WrongSetting({ message: `${message}. Set it in .env.local, which starts as a copy of .env.example` })),
			),
		);
	}
	const commands = yield* commandsOf(parts);
	const command = commands.find(({ name }) => name === wanted);
	if (command === undefined) {
		const list = commands.map(({ does, name }) => `  ${name.padEnd(16)}${does}`).join("\n");
		const named = wanted === "admin" || wanted === "seed" ? ` It appears once main.ts names ${wanted}.` : "";
		return yield* new UnknownCommand({
			message: `${wanted === undefined ? "Name a command" : `There is no command ${wanted}`}.${named} This app has:\n${list}`,
		});
	}
	return yield* Effect.mapError(command.run, wrongSetting);
});
