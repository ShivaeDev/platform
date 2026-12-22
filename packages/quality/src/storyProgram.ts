import { isCallExpression, isPropertyAccessExpression, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import type { ModuleLink } from "#compiler/linkedProgram.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { Compiler } from "#compiler/service.ts";
import { askSymbols } from "#compiler/symbols.ts";
import { importGraph } from "#imports/graph.ts";
import { installedModules } from "#installedModules.ts";
import { isTestCode } from "#naming/testName.ts";
import type { RuleInputs } from "#rule.ts";
import type { Origin } from "#rules/stories/collectionOrigins.ts";
import { declaresRoot, storyOrigins } from "#rules/stories/origins.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

export interface StoryProgram extends Pick<PackageProgram, "api" | "checker"> {
	readonly origin: (node: Node) => Origin;
	readonly trees: ReadonlyMap<string, Tree>;
}

// Every story rule asks where the called names of the test code come from, so those answers come together, and then those of the members that a name declared in the sources leads to.
function askCalls(compiled: PackageProgram, trees: readonly Tree[]): void {
	const called = trees.flatMap((tree) => nodesWhere(tree, isCallExpression)).map(({ expression }) => expression);
	askSymbols(
		compiled,
		called.flatMap((callee) => rootName(callee) ?? []),
	);
	askSymbols(
		compiled,
		called.flatMap((callee) => (isPropertyAccessExpression(callee) && declaresRoot(compiled.checker, callee) ? [callee.name] : [])),
	);
}

const build = Effect.fn("Stories.build")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const graph = yield* importGraph(inputs);
	const links = graph.edges.flatMap(({ from, specifier, to }): readonly ModuleLink[] =>
		to.kind === "file" ? [{ from, specifier, to: to.path }] : [],
	);
	const installed = yield* installedModules(inputs, graph.edges);
	const { compiled, trees } = yield* compiler.linkedProgram([...inputs.sources, ...installed.files], [...links, ...installed.links]);
	askCalls(
		compiled,
		[...trees].flatMap(([path, tree]) => (isTestCode(path) ? [tree] : [])),
	);
	return { api: compiled.api, checker: compiled.checker, origin: storyOrigins(compiled.checker), trees };
});

type Program = ReturnType<typeof build>;
const programs = new WeakMap<RuleInputs["sources"], Effect.Effect<StoryProgram, Effect.Error<Program>, Effect.Services<Program>>>();

// The story rules run on one scan, so they share one program over its sources and what those import.
export const storyProgram = Effect.fn("Stories.storyProgram")(function* (inputs: RuleInputs) {
	const known = programs.get(inputs.sources);
	if (known !== undefined) {
		return yield* known;
	}
	const program = yield* Effect.cached(build(inputs));
	programs.set(inputs.sources, program);
	return yield* program;
});
