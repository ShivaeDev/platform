import { Effect, Layer } from "effect";
import type { AppDescription, DescribedJobs } from "#AppDescription.ts";
import { describedHost } from "#describedHost.ts";
import type { ProcessErrors, ProcessServices, RunningErrors, RunningServices, Served } from "#describedProcess.ts";
import type { WrongSetting } from "#WrongSetting.ts";

export type WorkerDescription = AppDescription & { readonly jobs: DescribedJobs & { readonly runIn: "worker" } };

// A worker serves no RPC group, so its policy holds the built-in rules, sensitiveKeys and the models its repositories declare as they are built.
export function workerHost<const TApp extends WorkerDescription>(
	app: TApp,
): Layer.Layer<Served<TApp>, ProcessErrors<TApp> | RunningErrors<TApp> | WrongSetting, ProcessServices<TApp> | RunningServices<TApp>>;
export function workerHost(app: WorkerDescription): Layer.Layer<never, unknown, unknown> {
	return describedHost(app, "worker", () => Effect.succeed(Layer.empty));
}
