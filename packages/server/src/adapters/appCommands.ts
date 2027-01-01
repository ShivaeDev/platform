import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Cause, Effect, type Layer, Logger, Runtime, type Scope } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import { hostTeardown } from "#adapters/start.ts";
import { appCommand, type DescribedApp } from "#appCommand.ts";
import type { Served } from "#describedProcess.ts";
import type { Part } from "#ModuleLayer.ts";
import type { migrateApp } from "#migrateApp.ts";
import { startFailure } from "#startFailure.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { webHost } from "#webHost.ts";
import type { WorkerDescription, workerHost } from "#workerHost.ts";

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
type WorkerNeeds<TApp> = TApp extends WorkerDescription
	? Provided<{ "The worker needs a service that nothing provides": never }, Layer.Services<ReturnType<typeof workerHost<TApp>>>>
	: unknown;

interface Files<TApp, TWeb, E, R, TSeedNeeds> {
	readonly admin?: Extract<Part<Part<TApp, "auth">, "defaultRole">, string>;
	readonly app: () => Promise<{ readonly app: TApp }>;
	readonly seed?: () => Promise<{ readonly seed: Effect.Effect<unknown, unknown, TSeedNeeds> }>;
	readonly web: () => Promise<{ readonly web: Effect.Effect<TWeb, E, R> }>;
}

interface CheckedParts<TApp extends AppDescription, TWeb extends WebOptions, E, R, TSeedNeeds> {
	readonly app: () => Promise<{ readonly app: Parameters<typeof webHost<TApp, TWeb, E, R>>[0] & MigrationNeeds<TApp> & WorkerNeeds<TApp> }>;
	readonly seed?: () => Promise<{
		readonly seed: Provided<{ "The seed needs a service that nothing provides": never }, Exclude<TSeedNeeds, Served<TApp> | Scope.Scope>>;
	}>;
	readonly web: () => Promise<{ readonly web: Parameters<typeof webHost<TApp, TWeb, E, R>>[1] & WebNeeds<TApp, TWeb, E, R> }>;
}

// Nobody handles a rejection here on purpose: Node then prints it itself, and only Node names the file and the line of a mistake in the app's code.
function loaded<A>(file: () => Promise<A>) {
	return Effect.callback<A>((resume) => {
		void file().then((value) => {
			resume(Effect.succeed(value));
		});
	});
}

function provenBySignature(run: Effect.Effect<void, unknown, unknown>): Effect.Effect<void, unknown>;
function provenBySignature(run: Effect.Effect<void, unknown, unknown>): Effect.Effect<void, unknown, unknown> {
	return run;
}

export function appCommands<const TApp extends AppDescription, TWeb extends WebOptions, E, R, TSeedNeeds = never>(
	files: Files<TApp, TWeb, E, R, TSeedNeeds> & NoInfer<CheckedParts<TApp, TWeb, E, R, TSeedNeeds>>,
): void;
export function appCommands({ admin, app, seed, web }: Files<DescribedApp, WebOptions, unknown, unknown, unknown>): void {
	const parts = {
		admin,
		app: loaded(app),
		seed: seed === undefined ? undefined : Effect.flatMap(loaded(seed), (file) => file.seed),
		web: loaded(web),
	};
	const [command, ...args] = process.argv.slice(2);
	const reported = Effect.tapCause(provenBySignature(appCommand(parts, command, args)), (cause) =>
		Cause.hasInterruptsOnly(cause) ? Effect.void : Effect.logError(startFailure(cause)),
	);
	NodeRuntime.runMain(Effect.provideService(reported, Logger.LogToStderr, command === "auth-migration"), {
		disableErrorReporting: true,
		teardown: command === "start" || command === "worker" ? hostTeardown : Runtime.defaultTeardown,
	});
}
