import { Effect, Layer } from "effect";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import { ModuleReplacements } from "#ModuleReplacements.ts";

export function describedModules({ modules = appModules([]), replacements }: AppDescription): Effect.Effect<DescribedModules, DuplicateModuleQueue> {
	return Effect.provideService(modules, ModuleReplacements, { layer: replacements ?? Layer.empty });
}
