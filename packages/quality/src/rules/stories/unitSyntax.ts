import { type Expression, isAccessExpression, isCallExpression, isIdentifier, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { lineOf } from "#imports/sites.ts";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";
import { type ImportedName, nameOf } from "#units/importedNames.ts";

export interface Stand {
	readonly line: number;
	readonly what: string;
	readonly why: "mocks" | "provides";
}

const MOCKS: ReadonlySet<string> = new Set([
	"doMock",
	"fn",
	"hoisted",
	"importActual",
	"importMock",
	"mock",
	"mocked",
	"mockObject",
	"setSystemTime",
	"spyOn",
	"stubEnv",
	"stubGlobal",
	"useFakeTimers",
]);

const VITEST: ReadonlySet<string> = new Set(["vitest", "@effect/vitest"]);

function standOf({ module, path }: ImportedName): Stand["why"] | undefined {
	const [head = "", member = "", ...rest] = path;
	if (rest.length > 0) {
		return undefined;
	}
	if (VITEST.has(module) && head === "vi" && MOCKS.has(member)) {
		return "mocks";
	}
	if (module === "@effect/vitest" && ((head === "layer" && member === "") || (head === "it" && member === "layer"))) {
		return "provides";
	}
	const provides = (head === "Effect" && member.startsWith("provide")) || ((head === "Layer" || head === "ManagedRuntime") && member !== "");
	return module === "effect" && provides ? "provides" : undefined;
}

function usesValue(node: Node): node is Expression {
	return isAccessExpression(node) || (isIdentifier(node) && isCallExpression(node.parent) && node.parent.expression === node);
}

export function standIns(tree: Tree): readonly Stand[] {
	const bindings = importBindings(tree);
	const found = new Map<string, Stand>();
	for (const node of nodesWhere(tree, usesValue)) {
		const name = nameOf(node, bindings);
		const why = name === undefined ? undefined : standOf(name);
		const key = `${name?.module}#${name?.path.join(".")}`;
		if (why !== undefined && !found.has(key)) {
			found.set(key, { line: lineOf(tree, node), what: node.getText(tree), why });
		}
	}
	return [...found.values()];
}
