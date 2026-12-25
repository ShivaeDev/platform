import {
	type Expression,
	type Identifier,
	isCallExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	type Node,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { targetAt } from "#compiler/symbols.ts";
import { isTestSupport } from "#naming/testName.ts";
import { buildsData } from "#rules/stories/buildsData.ts";
import { engineOf } from "#rules/stories/engineOf.ts";
import type { ImportBindings } from "#rules/stories/importBindings.ts";
import { lastName } from "#rules/stories/lastName.ts";

const CONSTRUCTORS = /^(?:(?:make|create|build)(?:[A-Z]|$)|defineService$|layer(?:[A-Z]|$))/u;

// `makeOrders`, or `prisma.order.create` through a value of a module. A type builds only data: `OrderId.make("one")`.
function calledValue(node: Expression): Identifier | undefined {
	if (isIdentifier(node)) {
		return node;
	}
	const root = isPropertyAccessExpression(node) ? calledValue(node.expression) : undefined;
	return root !== undefined && /^[a-z]/u.test(root.text) ? root : undefined;
}

function isProduction(file: string): boolean {
	return !(isTestSupport(file) || file.includes("node_modules"));
}

// Where the constructor that a node calls comes from: the file that declares it, or the engine library.
export function constructed(node: Node, checker: Checker, bindings: ImportBindings): string | undefined {
	if (!(isCallExpression(node) || isNewExpression(node))) {
		return undefined;
	}
	const root = calledValue(node.expression);
	const { module } = bindings.get(root?.text ?? "") ?? {};
	if (root === undefined || module === undefined || module.startsWith("@shivaedev/test")) {
		return undefined;
	}
	const library = engineOf({ kind: "external", package: module, specifier: module }) !== undefined;
	if (isNewExpression(node)) {
		return library ? module : undefined;
	}
	if (!CONSTRUCTORS.test(lastName(node.expression) ?? "")) {
		return undefined;
	}
	const file = declarationsOf(targetAt(checker, root))[0]?.getSourceFile().fileName ?? "node_modules";
	return library || module.startsWith("@shivaedev/") || (isProduction(file) && !buildsData(node, checker)) ? file : undefined;
}
