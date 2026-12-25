import { Effect } from "effect";
import type { SourceFile as Tree } from "typescript/ast";
import { Compiler } from "#compiler/service.ts";
import { labelOf, outgoing, type Reached, type Trail, walkFrom } from "#imports/fences/reach.ts";
import type { ImportEdge, ImportGraph } from "#imports/graph.ts";
import { isTestCode, isTestSupport } from "#naming/testName.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { engineOf } from "#rules/stories/engineOf.ts";
import { pureImport } from "#rules/stories/pureImport.ts";
import { type LibraryUse, libraryUses } from "#rules/stories/unitSyntax.ts";
import { domUsers } from "#rules/test-names/domUsers.ts";

const KIT = "Drive the engine through the package's story kit in a story, or, if the code under test is pure,";

const CONTENT = "If it reads content that ships with the app, import that content as a module, such as with import.meta.glob. ";

function runtimeEdges(graph: ImportGraph, trees: ReadonlyMap<string, Tree>): ReadonlyMap<string, readonly ImportEdge[]> {
	return outgoing(graph.edges.filter((edge) => !(edge.type || pureImport(edge, trees.get(edge.from)))));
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
		message: `Is a unit test but reaches ${reached.match} (${labelOf(reached.target)}) through ${reached.path.join(" -> ")}. A unit test reaches no engine, directly or through what it imports. ${reached.match === "the file system" ? CONTENT : ""}${KIT} ${repair(reached.path)}`,
	};
}

const RUNTIME = /^(?:(?:Test)?Clock\.|(?:it|test)\.(?:effect|live)$)/u;
const RUNS = /^Effect\.run/u;
// An Effect gets these from the runtime without naming a service in its type.
const AMBIENT = /^(?:Config\.|DateTime\.now(?:AsDate|InCurrentZone)?$|Effect\.sleep$|Random\.)/u;
const PROVIDES = /^(?:Effect\.provide|Layer\.|ManagedRuntime\.|it\.layer$)/u;
const MOCKS = /^vi\.(?:doMock|fn$|hoisted|mock|spyOn|stub|useFakeTimers)/u;

function runtimeFinding(file: string, module: string, trail: Trail, use: LibraryUse): Finding {
	const chain = [...trail.path.slice(1, -1), `${module}:${use.line}`].join(" -> ");
	return {
		file,
		line: module === file ? use.line : trail.line,
		message: `This \`.unit\` test reaches \`${use.what}\` through \`${chain}\`. Exercise the Effect behaviour through the package story kit. A unit test may itself run an Effect that needs no service, clock, configuration or randomness.`,
	};
}

function standMessage({ what }: LibraryUse): string {
	return MOCKS.test(what)
		? `mocks with ${what}. A unit test calls real code with real values and stands nothing in for a collaborator.`
		: `provides services with ${what}. A unit test uses plain Vitest it, and an Effect that it runs needs no service.`;
}

function where(file: string, module: string, trail: Trail): string {
	return module === file ? "" : ` in ${module}, which it imports through ${trail.path.join(" -> ")},`;
}

function syntaxFindings(file: string, module: string, trail: Trail, found: readonly LibraryUse[], usesDom: boolean): readonly Finding[] {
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
	return (file: string): readonly Finding[] => {
		const walked = walkFrom(file, edgesFrom, engineOf);
		const modules = [...walked.visited].flatMap(([module, trail]) => {
			const tree = trees.get(module);
			return tree === undefined ? [] : [{ module, trail, uses: libraryUses(tree) }];
		});
		const runs = modules.some(({ module, uses }) => module === file && uses.some(({ what }) => RUNS.test(what)));
		const running = modules.flatMap(({ module, trail, uses }) =>
			uses
				.filter(({ what }) => RUNTIME.test(what) || (runs && AMBIENT.test(what)) || (module !== file && RUNS.test(what)))
				.map((use) => runtimeFinding(file, module, trail, use)),
		);
		if (running[0] !== undefined) {
			return [running[0]];
		}
		return [
			...walked.reached.map((reached) => reachFinding(file, reached)),
			...modules
				.filter(({ module }) => module === file || isTestSupport(module))
				.flatMap(({ module, trail, uses }) =>
					syntaxFindings(
						file,
						module,
						trail,
						uses.filter(({ what }) => MOCKS.test(what) || PROVIDES.test(what)),
						usingDom.has(module),
					),
				),
		];
	};
});
