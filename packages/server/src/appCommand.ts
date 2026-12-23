import { Config, Console, Effect, Layer } from "effect";
import { foundWorker } from "@shivaedev/environment/adapters/foundWorker.ts";
import { localSettings } from "@shivaedev/environment/adapters/localSettings.ts";
import type { DefinedAuth, RoleAuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import type { AppDescription } from "#AppDescription.ts";
import { checkedProcess } from "#adapters/checkedProcess.ts";
import { loaded } from "#adapters/loaded.ts";
import { UnknownCommand } from "#UnknownCommand.ts";
import type { WebOptions } from "#WebOptions.ts";
import { wrongSetting } from "#WrongSetting.ts";

export interface AppParts {
	readonly admin?: string | undefined;
	readonly app: Effect.Effect<{ readonly app: AppDescription & { readonly auth?: DefinedAuth | RoleAuthDeclaration<string> } }>;
	readonly seed: Effect.Effect<unknown, unknown> | undefined;
	readonly web: Effect.Effect<{ readonly web: Effect.Effect<WebOptions, unknown, unknown> }>;
}

// Each command loads only what it runs, so a migration and a worker start without the web server.
const setup = Effect.fnUntraced(function* (args: readonly string[]) {
	const { setupDatabases } = yield* loaded(() => import("#setupDatabases.ts"));
	const { layer } = yield* loaded(() => import("@effect/platform-node/NodeServices"));
	return yield* setupDatabases(args).pipe(Effect.provide(layer));
});

const start = Effect.fnUntraced(function* (app: AppDescription, web: AppParts["web"]) {
	if (app.jobs?.runIn === "worker") {
		yield* Effect.sync(() => foundWorker.publish(undefined));
	}
	const options = yield* web;
	const { webHost } = yield* loaded(() => import("#webHost.ts"));
	return yield* Layer.launch(checkedProcess(webHost)(app, options.web));
});

const worker = Effect.fnUntraced(function* (app: AppDescription) {
	const { workerHost } = yield* loaded(() => import("#workerHost.ts"));
	return yield* Layer.launch(checkedProcess(workerHost)(app));
});

const migrate = Effect.fnUntraced(function* (app: AppDescription) {
	const { migrateApp } = yield* loaded(() => import("#migrateApp.ts"));
	yield* checkedProcess(migrateApp)(app);
});

const admin = Effect.fnUntraced(function* (auth: RoleAuthDeclaration<string>, role: string) {
	const { provisionAdmin } = yield* loaded(() => import("@shivaedev/identity/server/better-auth/provisionAdmin.ts"));
	const { email } = yield* provisionAdmin(auth, role);
	yield* Effect.logInfo(`Administrator ready: ${email}`);
});

const authMigration = Effect.fnUntraced(function* (auth: DefinedAuth | RoleAuthDeclaration<string>) {
	const { generateBetterAuthMigration } = yield* loaded(() => import("@shivaedev/identity/server/better-auth/migrations/generate.ts"));
	const { postgresLayer } = yield* loaded(() => import("@shivaedev/sql/postgresLayer.ts"));
	const url = yield* Config.Redacted("DATABASE_URL");
	yield* Console.log(yield* generateBetterAuthMigration(auth).pipe(Effect.provide(postgresLayer(url)), Effect.scoped));
});

const commandsOf = Effect.fnUntraced(function* (parts: AppParts) {
	const { app } = yield* parts.app;
	const { admin: role, seed, web } = parts;
	const { auth, jobs } = app;
	return [
		{ does: "Run the web server", name: "start", run: start(app, web) },
		...(jobs?.runIn === "worker" ? [{ does: "Run the jobs", name: "worker", run: worker(app) }] : []),
		{ does: "Apply the migrations", name: "migrate", run: migrate(app) },
		{ does: "Create the local databases, with --fresh an empty one", name: "setup", run: Effect.void },
		...(seed === undefined ? [] : [{ does: "Fill the local database", name: "seed", run: seed }]),
		...(role === undefined || auth?.roles === undefined
			? []
			: [{ does: "Create the administrator that ADMIN_EMAIL and ADMIN_PASSWORD name", name: "admin", run: admin(auth, role) }]),
		...(auth === undefined
			? []
			: [{ does: "Print a migration for what the sign-in needs and the database lacks", name: "auth-migration", run: authMigration(auth) }]),
	];
});

export const appCommand = Effect.fnUntraced(function* (parts: AppParts, wanted: string | undefined, args: readonly string[]) {
	yield* localSettings;
	// The databases are prepared while the development server starts, also for an app that does not load yet.
	if (wanted === "setup") {
		return yield* setup(args);
	}
	const commands = yield* commandsOf(parts);
	const command = commands.find(({ name }) => name === wanted);
	if (command === undefined) {
		const list = commands.map(({ does, name }) => `  ${name.padEnd(16)}${does}`).join("\n");
		return yield* new UnknownCommand({
			message: `${wanted === undefined ? "Name a command" : `There is no command ${wanted}`}. This app has:\n${list}`,
		});
	}
	return yield* Effect.mapError(command.run, wrongSetting);
});
