import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, type Layer } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import { loaded } from "#adapters/loaded.ts";
import { hostTeardown } from "#adapters/start.ts";
import { type AppParts, appCommand } from "#appCommand.ts";
import type { Part } from "#describedProcess.ts";
import type { migrateApp } from "#migrateApp.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { webHost } from "#webHost.ts";
import type { workerHost } from "#workerHost.ts";

// Each service in a tuple of its own, because the compiler would print a plain union by its alias, without one name.
type Named<TMissing> = TMissing extends unknown ? readonly [TMissing] : never;
type Provided<TNeeds, TMissing> = [TMissing] extends [never] ? unknown : { readonly [TKey in keyof TNeeds]: Named<TMissing> };
type WebNeeds<TApp extends AppDescription, TWeb extends WebOptions, E, R> = Provided<
	{ "The web server needs a service that nothing provides": never },
	Layer.Services<ReturnType<typeof webHost<TApp, TWeb, E, R>>>
>;
type MigrationNeeds<TApp extends AppDescription> = Provided<
	{ "The migration needs a service that nothing provides": never },
	Effect.Services<ReturnType<typeof migrateApp<TApp>>>
>;
type WorkerNeeds<TApp> = TApp extends Parameters<typeof workerHost>[0]
	? Provided<{ "The worker needs a service that nothing provides": never }, Layer.Services<ReturnType<typeof workerHost<TApp>>>>
	: unknown;

interface FileParts {
	readonly admin?: string;
	readonly app: () => Promise<Effect.Success<AppParts["app"]>>;
	readonly seed?: () => Promise<{ readonly seed: Effect.Effect<unknown, unknown> }>;
	readonly web: () => Promise<Effect.Success<AppParts["web"]>>;
}

interface CheckedParts<TApp extends AppDescription, TWeb extends WebOptions, E, R> {
	readonly app: () => Promise<{ readonly app: Parameters<typeof webHost<TApp, TWeb, E, R>>[0] & MigrationNeeds<TApp> & WorkerNeeds<TApp> }>;
	readonly web: () => Promise<{ readonly web: Parameters<typeof webHost<TApp, TWeb, E, R>>[1] & WebNeeds<TApp, TWeb, E, R> }>;
}

export function appCommands<const TApp extends AppDescription, TWeb extends WebOptions, E, R>(
	parts: {
		readonly admin?: Extract<Part<Part<TApp, "auth">, "defaultRole">, string>;
		readonly app: () => Promise<{ readonly app: TApp }>;
		readonly seed?: () => Promise<{ readonly seed: Effect.Effect<unknown, unknown> }>;
		readonly web: () => Promise<{ readonly web: Effect.Effect<TWeb, E, R> }>;
	} & NoInfer<CheckedParts<TApp, TWeb, E, R>>,
): void;
export function appCommands({ admin, app, seed, web }: FileParts): void {
	const parts = {
		admin,
		app: loaded(app),
		seed: seed === undefined ? undefined : Effect.flatMap(loaded(seed), (file) => file.seed),
		web: loaded(web),
	};
	const [command, ...args] = process.argv.slice(2);
	NodeRuntime.runMain(
		appCommand(parts, command, args).pipe(Effect.provide(NodeServices.layer)),
		command === "start" || command === "worker" ? { teardown: hostTeardown } : {},
	);
}
