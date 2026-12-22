import { Effect, Layer } from "effect";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { ModuleReplacements } from "#ModuleReplacements.ts";

export function describedModules({ modules, replacements }: AppDescription) {
	return modules === undefined ? Effect.undefined : Effect.provideService(modules, ModuleReplacements, { layer: replacements ?? Layer.empty });
}

// Every sign-in and account deletion counts its attempts, so each process has a store and a module's own store replaces it.
export function describedServices(app: AppDescription, modules: DescribedModules | undefined, process: "web" | "worker") {
	const replacements = Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty);
	const jobs = Layer.mergeAll(Layer.empty, app.jobs?.client ?? Layer.empty).pipe(Layer.provideMerge(replacements));
	const services = Layer.mergeAll(Layer.empty, modules?.services ?? Layer.empty).pipe(Layer.provideMerge(jobs), Layer.merge(replacements));
	const running =
		app.jobs?.runIn === process
			? Layer.mergeAll(Layer.empty, modules?.workers ?? Layer.empty).pipe(
					Layer.provide(Layer.mergeAll(Layer.empty, app.jobs.services ?? Layer.empty, replacements)),
					Layer.provideMerge(services),
				)
			: services;
	return running.pipe(Layer.provideMerge(memoryStore));
}
