import { FileSystem } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { genericMethod } from "@shivaedev/service/genericMethod.ts";
import { initializeCompiler } from "#compiler/initialize.ts";
import { linkedProgram } from "#compiler/linkedProgram.ts";
import { moduleProgram } from "#compiler/moduleProgram.ts";
import { packageProgram } from "#compiler/packageProgram.ts";
import { readJson } from "#compiler/readJson.ts";
import { resolveModules } from "#compiler/resolveModules.ts";
import { sourceTrees } from "#compiler/sourceTrees.ts";

export const Compiler = defineService({
	id: "@shivaedev/quality/Compiler",
	initialize: initializeCompiler,
	methods: (state) => ({
		linkedProgram: linkedProgram(state),
		moduleProgram: moduleProgram(state),
		packageProgram: packageProgram(state),
		readJson: readJson(state),
		resolveModules: resolveModules(state),
		sourceTrees: genericMethod(sourceTrees(state)),
	}),
	requires: [FileSystem.FileSystem],
});
