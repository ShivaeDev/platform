import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { RuleInputs } from "#rule.ts";

const DECLARES = /\bdeclare\s+module\b/u;

// A host or a bundler can supply a module no package installs; a script declares it for the type checker.
export const ambientModules = Effect.fn("Imports.ambientModules")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => DECLARES.test(text)));
	return new Set([...trees.values()].flatMap((tree) => tree.ambientModuleNames));
});
