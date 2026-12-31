import {
	type CallExpression,
	type Expression,
	isBinaryExpression,
	isCallExpression,
	isConstructorDeclaration,
	isIdentifier,
	isPropertyAccessExpression,
	type Node,
	SyntaxKind,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { declaredAt, isFunctionLike, isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeAt } from "#compiler/symbols.ts";
import { freshObject } from "#freshObject.ts";

function propertyName(node: Expression, checker: Checker): string | undefined {
	const type = typeAt(checker, node);
	return type.isStringLiteralType() || type.isNumberLiteralType() ? String(type.value) : undefined;
}

function readonlyProperty(checker: Checker, target: Expression, key: string): boolean {
	const type = typeAt(checker, target);
	return (isUnionOrIntersection(type) ? type.getTypes() : [type]).some((part) => {
		const property = propertyOf(part, key);
		return property !== undefined && checker.isReadonlySymbol(property);
	});
}

function scopeState(checker: Checker, target: Expression, key: string): boolean {
	if (key !== "state") {
		return false;
	}
	return declaredAt(propertyOf(typeAt(checker, target), "state"), /(?:^|\/)effect\/(?:src|dist(?:\/[^/]+)?)\/Scope\.(?:d\.)?ts$/iu);
}

function overwritten(checker: Checker, target: Expression, keys: readonly string[]): string | undefined {
	const key = keys.find((name) => readonlyProperty(checker, target, name) || scopeState(checker, target, name));
	return key === undefined ? undefined : written(checker, target, key);
}

function written(checker: Checker, target: Expression, key: string): string {
	return `Writes ${key} on ${checker.typeToString(typeAt(checker, target))}. Use the native constructor or copy API and preserve the declared readonly type; use Scope.close for Scope state.`;
}

function assignedKeys(checker: Checker, source: Expression): readonly string[] {
	return typeAt(checker, source)
		.getProperties()
		.map((property) => property.name);
}

// TypeScript itself refuses to assign to a readonly field, but Scope declares its state as writable.
function stateTarget(node: Node): Expression | undefined {
	return isBinaryExpression(node)
		&& node.operatorToken.kind === SyntaxKind.EqualsToken
		&& isPropertyAccessExpression(node.left)
		&& node.left.name.text === "state"
		? node.left.expression
		: undefined;
}

export function writeCandidate(node: Node): boolean {
	return (
		stateTarget(node) !== undefined
		|| (isCallExpression(node)
			&& isPropertyAccessExpression(node.expression)
			&& isIdentifier(node.expression.expression)
			&& ((node.expression.expression.text === "Object" && ["assign", "defineProperty"].includes(node.expression.name.text))
				|| (node.expression.expression.text === "Reflect" && node.expression.name.text === "set")))
	);
}

function constructorInitialization(node: Node, target: Expression): boolean {
	if (target.kind !== SyntaxKind.ThisKeyword) {
		return false;
	}
	for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
		if (isConstructorDeclaration(parent)) {
			return true;
		}
		if (isFunctionLike(parent)) {
			break;
		}
	}
	return false;
}

function callWrite(node: CallExpression, checker: Checker): string | undefined {
	const target = node.arguments[0];
	if (target === undefined || constructorInitialization(node, target) || freshObject(checker, node, target)) {
		return undefined;
	}
	const method = isPropertyAccessExpression(node.expression) ? node.expression.name.text : undefined;
	if (method === "assign") {
		return overwritten(
			checker,
			target,
			node.arguments.slice(1).flatMap((source) => assignedKeys(checker, source)),
		);
	}
	const argument = node.arguments[1];
	const key = argument === undefined ? undefined : propertyName(argument, checker);
	return key === undefined ? undefined : overwritten(checker, target, [key]);
}

export function readonlyWrite(node: Node, checker: Checker): string | undefined {
	if (isCallExpression(node)) {
		return callWrite(node, checker);
	}
	const target = stateTarget(node);
	return target !== undefined && scopeState(checker, target, "state") ? written(checker, target, "state") : undefined;
}
