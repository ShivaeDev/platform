import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { namedImports } from "#imports/named.ts";
import type { SourceFile } from "#rule.ts";

const DEFINE_MODULE = "@shivaedev/contract/defineModule.ts";

export const definedModules = Effect.fn("Imports.definedModules")(function* (sources: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(sources.filter(({ text }) => text.includes(DEFINE_MODULE)));
	return new Set([...trees].flatMap(([{ path }, tree]) => (namedImports(tree).some(({ name }) => name === "defineModule") ? [path] : [])));
});
