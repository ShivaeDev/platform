import { FileSystem } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { initializeCompiler } from "#compiler/initialize.ts";
import { packageProgram } from "#compiler/packageProgram.ts";
import { sourceTrees } from "#compiler/sourceTrees.ts";

export const Compiler = defineService({
	id: "@shivaedev/quality/Compiler",
	initialize: initializeCompiler,
	methods: (state) => ({ packageProgram: packageProgram(state), sourceTrees: sourceTrees(state) }),
	requires: [FileSystem.FileSystem],
});
