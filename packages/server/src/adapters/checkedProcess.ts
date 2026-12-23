import type { Effect, Layer } from "effect";
import type { AppDescription } from "#AppDescription.ts";
import type { migrateApp } from "#migrateApp.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { webHost } from "#webHost.ts";
import type { workerHost } from "#workerHost.ts";

type Web = Effect.Effect<WebOptions, unknown, unknown>;

// The signature of appCommands proves that the app's own description leaves nothing open, which a plain AppDescription cannot say again.
export function checkedProcess(build: typeof webHost): (app: AppDescription, web: Web) => Layer.Layer<never, unknown>;
export function checkedProcess(build: typeof workerHost): (app: AppDescription) => Layer.Layer<never, unknown>;
export function checkedProcess(build: typeof migrateApp): (app: AppDescription) => Effect.Effect<void, unknown>;
export function checkedProcess(build: unknown): unknown {
	return build;
}
