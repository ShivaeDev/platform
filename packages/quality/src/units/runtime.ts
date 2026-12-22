import { isAccessExpression, type SourceFile as Tree } from "@typescript/native/ast";
import { type Trail, walkFrom } from "#imports/fences/reach.ts";
import type { ImportEdge } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";
import type { Finding } from "#rule.ts";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";
import { type ImportedName, nameOf, takenNames } from "#units/importedNames.ts";

export const PURE_REPAIR = "Exercise the Effect behaviour through the package story kit, or test an existing pure API without the runner.";

const EFFECT_TESTS: ReadonlySet<string> = new Set(["effect", "live", "scoped", "scopedLive"]);

interface RuntimeUse {
	readonly line: number;
	readonly what: string;
}

function runtimeOf(name: ImportedName | undefined): string | undefined {
	const [head = "", member = ""] = name?.path ?? [];
	if (name?.module === "@effect/vitest") {
		return (head === "it" || head === "test") && EFFECT_TESTS.has(member) ? `${head}.${member}` : undefined;
	}
	if (name?.module !== "effect") {
		return undefined;
	}
	if (head === "Clock" || head === "TestClock") {
		return name.path.join(".");
	}
	return head === "Effect" && member.startsWith("run") ? `Effect.${member}` : undefined;
}

function firstRuntimeUse(tree: Tree): RuntimeUse | undefined {
	const bindings = importBindings(tree);
	const members = nodesWhere(tree, isAccessExpression).map((node) => ({ name: nameOf(node, bindings), node }));
	const [first] = [...tree.statements.flatMap(takenNames), ...members]
		.flatMap(({ name, node }) => {
			const what = runtimeOf(name);
			return what === undefined ? [] : [{ node, what }];
		})
		.sort((a, b) => a.node.pos - b.node.pos);
	return first === undefined ? undefined : { line: lineOf(tree, first.node), what: first.what };
}

export function runtime(trees: ReadonlyMap<string, Tree>) {
	const known = new Map<string, RuntimeUse | undefined>();

	function runtimeUse(module: string): RuntimeUse | undefined {
		if (!known.has(module)) {
			const tree = trees.get(module);
			known.set(module, tree === undefined ? undefined : firstRuntimeUse(tree));
		}
		return known.get(module);
	}

	function findings(file: string, visited: ReadonlyMap<string, Trail>): readonly Finding[] {
		const found: Finding[] = [];
		for (const [module, trail] of visited) {
			const use = runtimeUse(module);
			if (use === undefined) {
				continue;
			}
			const chain = [...trail.path.slice(1, -1), `${module}:${use.line}`].join(" -> ");
			found.push({
				file,
				line: module === file ? use.line : trail.line,
				message: `This \`.unit\` test reaches \`${use.what}\` through \`${chain}\`. ${PURE_REPAIR}`,
			});
		}
		return found;
	}

	return (file: string, edgesFrom: ReadonlyMap<string, readonly ImportEdge[]>): Finding | undefined => {
		const own = findings(file, new Map([[file, { line: 0, path: [file] }]]));
		const imported = (edgesFrom.get(file) ?? []).flatMap((edge) => {
			if (edge.to.kind !== "file") {
				return [];
			}
			const visited = walkFrom(edge.to.path, edgesFrom, () => undefined).visited;
			const trails = new Map([...visited].map(([module, trail]) => [module, { line: edge.line, path: [file, ...trail.path] }]));
			return findings(file, trails);
		});
		return [...own, ...imported].sort((a, b) => (a.line ?? 0) - (b.line ?? 0))[0];
	};
}
