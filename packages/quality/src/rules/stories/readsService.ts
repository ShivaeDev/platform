import {
	type Expression,
	type Identifier,
	isCallExpression,
	isClassDeclaration,
	isIdentifier,
	isPropertyAccessExpression,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { targetAt } from "#compiler/symbols.ts";
import { lastName } from "#rules/stories/lastName.ts";

const SERVICES = /^(?:defineService|Service|Tag|GenericTag|Reference)$/u;
const CAPITAL = /^[A-Z]/u;

// `class Orders extends Context.Service<Orders>()("Orders") {}` or `const Orders = defineService({ ... })`
function definition(node: Node): Expression | undefined {
	if (isClassDeclaration(node)) {
		const base = node.heritageClauses?.[0]?.types[0];
		return base !== undefined && "expression" in base ? base.expression : undefined;
	}
	return isVariableDeclaration(node) ? node.initializer : undefined;
}

function definesService(node: Node): boolean {
	const defined = definition(node);
	return defined !== undefined && SERVICES.test(lastName(defined) ?? "");
}

function reads({ parent }: Node): boolean {
	if (isPropertyAccessExpression(parent)) {
		return parent.name.text !== "of";
	}
	return isYieldExpression(parent) || (isCallExpression(parent) && /^Effect\.(?!provide)/u.test(parent.expression.getText()));
}

// Asking the compiler about every name of a story is slow, so only a name that is written and read like a service counts: `yield* Orders`.
export function mayNameService(node: Node): node is Identifier {
	return isIdentifier(node) && CAPITAL.test(node.text) && reads(node);
}

// Effect names its own services twice: `SqlClient.SqlClient`.
function namesEffectService(node: Node): boolean {
	return (
		isPropertyAccessExpression(node)
		&& isIdentifier(node.expression)
		&& node.expression.text === node.name.text
		&& CAPITAL.test(node.name.text)
		&& reads(node)
	);
}

export function readsService(node: Node, checker: Checker): boolean {
	return mayNameService(node) ? declarationsOf(targetAt(checker, node)).some(definesService) : namesEffectService(node);
}
