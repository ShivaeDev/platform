import {
	type Expression,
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

// `Orders`, or `SqlClient.SqlClient` as Effect names its own services.
function serviceName(node: Node, checker: Checker): boolean {
	return isPropertyAccessExpression(node)
		? isIdentifier(node.expression) && node.expression.text === node.name.text && /^[A-Z]/u.test(node.name.text)
		: isIdentifier(node) && declarationsOf(targetAt(checker, node)).some(definesService);
}

function reads({ parent }: Node): boolean {
	if (isPropertyAccessExpression(parent)) {
		return parent.name.text !== "of";
	}
	return isYieldExpression(parent) || (isCallExpression(parent) && /^Effect\.(?!provide)/u.test(parent.expression.getText()));
}

export function readsService(node: Node, checker: Checker): boolean {
	return reads(node) && serviceName(node, checker);
}
