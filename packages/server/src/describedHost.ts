import { Effect, Layer } from "effect";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import type { AppJob } from "#AppJob.ts";
import { describedDatabase } from "#describedDatabase.ts";
import { describedModules } from "#describedModules.ts";
import { describedServices } from "#describedServices.ts";
import { errorLines } from "#errorLines.ts";
import { hostJobs } from "#hostJobs.ts";
import type { HostSensitivePolicy } from "#hostSensitiveKeys.ts";
import { redactedHost } from "#redactedHost.ts";
import { waitingUses } from "#WaitingUses.ts";

interface Described {
	readonly jobs: readonly AppJob[];
	readonly modules: DescribedModules;
	readonly sensitive: HostSensitivePolicy;
}

// The web server and the worker of an app are the same process, except that one of them also serves.
export function describedHost(
	app: AppDescription,
	process: "seed" | "web" | "worker",
	serving: (described: Described) => Effect.Effect<Layer.Layer<never, unknown, unknown>, unknown, unknown>,
): Layer.Layer<never, unknown, unknown> {
	return redactedHost(app.sensitiveKeys, Layer.mergeAll(app.preflight ?? Layer.empty), (sensitive) =>
		Layer.unwrap(
			Effect.gen(function* () {
				const modules = yield* describedModules(app);
				const jobs = [...modules.jobs, ...(yield* hostJobs(app))];
				return (yield* serving({ jobs, modules, sensitive })).pipe(
					Layer.provideMerge(yield* describedServices(app, modules, jobs, process)),
					Layer.provideMerge(yield* describedDatabase(app, modules, process)),
				);
			}),
		),
	).pipe(Layer.provide(Layer.merge(errorLines(app), waitingUses(app))));
}
