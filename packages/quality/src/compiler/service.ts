import { FileSystem } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { initializeCompiler } from "#compiler/initialize.ts";
import { moduleProgram } from "#compiler/moduleProgram.ts";
import { packageProgram } from "#compiler/packageProgram.ts";
import { resolveModules } from "#compiler/resolveModules.ts";
import { sourceTrees } from "#compiler/sourceTrees.ts";

export const Compiler = defineService({
	id: "@shivaedev/quality/Compiler",
	initialize: initializeCompiler,
	methods: (state) => ({
		moduleProgram: moduleProgram(state),
		packageProgram: packageProgram(state),
		resolveModules: resolveModules(state),
		sourceTrees: sourceTrees(state),
	}),
	requires: [FileSystem.FileSystem],
});
