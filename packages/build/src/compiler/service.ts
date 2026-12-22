import { defineService } from "@shivaedev/service/defineService.ts";
import { initializeCompiler } from "#compiler/initialize.ts";
import { moduleProgram } from "#compiler/moduleProgram.ts";
import { projectConfig } from "#compiler/projectConfig.ts";
import { resolvedModule } from "#compiler/resolvedModule.ts";
import { sourceTrees } from "#compiler/sourceTrees.ts";

export const Compiler = defineService({
	id: "@shivaedev/build/Compiler",
	initialize: initializeCompiler,
	methods: (state) => ({
		moduleProgram: moduleProgram(state),
		projectConfig: projectConfig(state),
		resolvedModule: resolvedModule(state),
		sourceTrees: sourceTrees(state),
	}),
	requires: [],
});
