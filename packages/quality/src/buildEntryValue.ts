import {
	type Expression,
	type Identifier,
	isAsExpression,
	isBlock,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAssignment,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isSourceFile,
	isStringLiteral,
	isVariableStatement,
	type Node,
	NodeFlags,
	type ObjectLiteralExpression,
	type ParameterDeclaration,
	type Statement,
} from "@typescript/native/ast";
import { isFunctionLike } from "#compiler/nodes.ts";

export type BuildBindings = ReadonlyMap<ParameterDeclaration, Expression>;

export function declaredValue(statements: readonly Statement[], name: string): Expression | undefined {
	return statements
		.filter(isVariableStatement)
		.filter(({ declarationList }) => declarationList.flags & NodeFlags.Const)
		.flatMap(({ declarationList }) => declarationList.declarations)
		.find((declaration) => isIdentifier(declaration.name) && declaration.name.text === name)?.initializer;
}

function initializer(node: Identifier, bindings: BuildBindings): Expression | undefined {
	for (let scope: Node | undefined = node.parent; scope !== undefined; scope = scope.parent) {
		const parameter = isFunctionLike(scope) ? scope.parameters.find((entry) => isIdentifier(entry.name) && entry.name.text === node.text) : undefined;
		if (parameter !== undefined) {
			return bindings.get(parameter);
		}
		const value = isSourceFile(scope) || isBlock(scope) ? declaredValue(scope.statements, node.text) : undefined;
		if (value !== undefined) {
			return value;
		}
	}
	return undefined;
}

export function buildEntryValue(node: Expression, bindings: BuildBindings = new Map(), active: ReadonlySet<Node> = new Set()): Expression {
	if (active.has(node)) {
		return node;
	}
	const visited = new Set([...active, node]);
	if (isIdentifier(node)) {
		const value = initializer(node, bindings);
		return value === undefined ? node : buildEntryValue(value, bindings, visited);
	}
	return isAsExpression(node) || isSatisfiesExpression(node) || isParenthesizedExpression(node)
		? buildEntryValue(node.expression, bindings, visited)
		: node;
}

export function buildOption(options: ObjectLiteralExpression, name: string): Expression | undefined {
	for (const property of options.properties) {
		const key = isPropertyAssignment(property) || isShorthandPropertyAssignment(property) ? property.name : undefined;
		if (key === undefined || !(isIdentifier(key) || isStringLiteral(key)) || key.text !== name) {
			continue;
		}
		if (isPropertyAssignment(property)) {
			return property.initializer;
		}
		return isIdentifier(key) ? key : undefined;
	}
	return undefined;
}
