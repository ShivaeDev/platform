import { Effect, Layer } from "effect";
import type { AppDescription, DescribedJobs } from "#AppDescription.ts";
import { announcedRelease } from "#appRelease.ts";
import { describedDatabase } from "#describedDatabase.ts";
import { describedJobs } from "#describedJobs.ts";
import type { ProcessErrors, ProcessServices, RunningErrors, RunningServices, Served } from "#describedProcess.ts";
import { describedModules, describedServices } from "#describedServices.ts";
import { errorLines } from "#errorLines.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import { hostPreflight } from "#hostPreflight.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { redactedHost } from "#redactedHost.ts";
import { waitingUses } from "#WaitingUses.ts";
import type { WrongSetting } from "#WrongSetting.ts";

export type WorkerDescription = AppDescription & { readonly jobs: DescribedJobs & { readonly runIn: "worker" } };

// A worker serves no RPC group, so its policy holds the built-in rules, sensitiveKeys and the models its repositories declare as they are built.
export function workerHost<const TApp extends WorkerDescription>(
	app: TApp,
): Layer.Layer<Served<TApp>, ProcessErrors<TApp> | RunningErrors<TApp> | WrongSetting, ProcessServices<TApp> | RunningServices<TApp>>;
export function workerHost(app: WorkerDescription): Layer.Layer<never, unknown, unknown> {
	const masked = { config: { sensitiveKeys: app.sensitiveKeys ?? [] } };
	return redactedHost(masked, () =>
		Layer.unwrap(
			Effect.gen(function* () {
				const release = yield* announcedRelease;
				const modules = yield* describedModules(app);
				const jobs = yield* describedJobs(app, modules);
				return (yield* describedServices(app, modules, jobs, "worker")).pipe(
					Layer.provideMerge(yield* describedDatabase(app, modules, "worker", release)),
				);
			}),
		),
	).pipe(
		Layer.provideMerge(hostPreflight(app.preflight, hostSensitiveKeys(masked))),
		Layer.provide(Layer.mergeAll(errorLines(app), waitingUses(app), hostCrypto, hostModels())),
	);
}
