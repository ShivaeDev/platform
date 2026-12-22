import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { labelOf, outgoing, type Reached, type Trail, walkFrom } from "#imports/fences/reach.ts";
import type { ImportEdge, ImportGraph } from "#imports/graph.ts";
import { isTestCode, isTestSupport } from "#naming/testName.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { engineOf } from "#rules/stories/engineOf.ts";
import { pureNetImport } from "#rules/stories/pureNetImport.ts";
import { type Stand, standIns } from "#rules/stories/unitSyntax.ts";
import { domUsers } from "#rules/test-names/domUsers.ts";
import { runtime } from "#units/runtime.ts";

const KIT = "Drive the engine through the package's story kit in a story, or, if the code under test is pure,";

function runtimeEdges(graph: ImportGraph, trees: ReadonlyMap<string, Tree>): ReadonlyMap<string, readonly ImportEdge[]> {
	return outgoing(graph.edges.filter((edge) => edge.kind === "import" && !edge.type && !pureNetImport(edge, trees.get(edge.from))));
}

function repair(path: readonly string[]): string {
	const [, first, ...rest] = path;
	if (first === undefined || rest.length === 0) {
		return "remove that import from the .unit file.";
	}
	return isTestSupport(first)
		? `give the .unit file fixtures from a test-support module that reaches no engine instead of ${first}.`
		: `split ${first}: move the pure code under test into its own module that reaches no engine, and test that module in the .unit file.`;
}

function reachFinding(file: string, reached: Reached<string>): Finding {
	return {
		file,
		line: reached.line,
		message: `Is a unit test but reaches ${reached.match} (${labelOf(reached.target)}) through ${reached.path.join(" -> ")}. A unit test reaches no engine, directly or through what it imports. ${KIT} ${repair(reached.path)}`,
	};
}

function standMessage(stand: Stand): string {
	return stand.why === "mocks"
		? `mocks with ${stand.what}. A unit test calls real code with real values and stands nothing in for a collaborator.`
		: `provides services with ${stand.what}. A unit test uses plain Vitest it and pure APIs without an Effect runner or clock.`;
}

function where(file: string, module: string, trail: Trail): string {
	return module === file ? "" : ` in ${module}, which it imports through ${trail.path.join(" -> ")},`;
}

function syntaxFindings(file: string, module: string, trail: Trail, found: readonly Stand[], usesDom: boolean): readonly Finding[] {
	function line(own: number): number {
		return module === file ? own : trail.line;
	}
	const stands = found.map((stand) => ({
		file,
		line: line(stand.line),
		message: `Is a unit test but${where(file, module, trail)} ${standMessage(stand)} ${KIT} test it in the .unit file without stand-ins.`,
	}));
	const dom = usesDom
		? [
				{
					file,
					line: line(1),
					message: `Is a unit test but${where(file, module, trail)} uses the DOM. A unit test runs without one. ${KIT} test it in the .unit file without the DOM.`,
				},
			]
		: [];
	return [...stands, ...dom];
}

export const unitTests = Effect.fn("Stories.unitTests")(function* (graph: ImportGraph, { sources }: Pick<RuleInputs, "sources">) {
	const compiler = yield* Compiler;
	const trees = new Map([...(yield* compiler.sourceTrees(sources))].map(([{ path }, tree]) => [path, tree]));
	const usingDom = yield* domUsers(sources.filter(({ path }) => isTestCode(path)));
	const edgesFrom = runtimeEdges(graph, trees);
	const reachedRuntime = runtime(trees);
	return (file: string): readonly Finding[] => {
		const first = reachedRuntime(file, edgesFrom);
		if (first !== undefined) {
			return [first];
		}
		const walked = walkFrom(file, edgesFrom, engineOf);
		const checked = [...walked.visited].filter(([module]) => module === file || isTestSupport(module));
		return [
			...[...walked.reached].sort((a, b) => a.line - b.line).map((reached) => reachFinding(file, reached)),
			...checked.flatMap(([module, trail]) => {
				const tree = trees.get(module);
				return tree === undefined ? [] : syntaxFindings(file, module, trail, standIns(tree), usingDom.has(module));
			}),
		];
	};
});
