import { Effect, Option } from "effect";
import type { CompilerState } from "#compiler/initialize.ts";
import type { ProjectConfig } from "#compiler/projectConfig.ts";

export function resolvedModule({ started }: CompilerState) {
	return Effect.fn("Compiler.resolvedModule")(function* (config: ProjectConfig, root: string, specifier: string) {
		const { api } = yield* started;
		return yield* Effect.sync(() =>
			Option.fromUndefinedOr(api.createModuleResolver(config.options).resolveModuleName(specifier, root).resolvedModule?.resolvedFileName),
		);
	});
}
