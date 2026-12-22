import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { RuleInputs } from "#rule.ts";

const DECLARES = /\bdeclare\s+module\b/u;

function covers(pattern: string, name: string): boolean {
	const [head = "", tail] = pattern.split("*");
	return tail === undefined ? pattern === name : name.startsWith(head) && name.endsWith(tail);
}

// A host or a bundler can supply a module no package installs; a script declares it for the type checker.
export const ambientModules = Effect.fn("Imports.ambientModules")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => DECLARES.test(text)));
	const declared = [...trees.values()].flatMap((tree) => tree.ambientModuleNames);
	return (name: string) => declared.some((pattern) => covers(pattern, name));
});
