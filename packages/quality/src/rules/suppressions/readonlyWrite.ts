import {
	type CallExpression,
	type Expression,
	isBinaryExpression,
	isCallExpression,
	isConstructorDeclaration,
	isDeleteExpression,
	isElementAccessExpression,
	isIdentifier,
	isNumericLiteral,
	isPostfixUnaryExpression,
	isPrefixUnaryExpression,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declaredAt, isFunctionLike, isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeAt } from "#compiler/symbols.ts";
import { freshObject } from "#freshObject.ts";

function propertyName(node: Expression, checker: Checker): string | undefined {
	if (isStringLiteralLikeNode(node) || isNumericLiteral(node)) {
		return node.text;
	}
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
	return key === undefined
		? undefined
		: `Writes ${key} on ${checker.typeToString(typeAt(checker, target))}. Use the native constructor or copy API and preserve the declared readonly type; use Scope.close for Scope state.`;
}

function assignedKeys(checker: Checker, source: Expression): readonly string[] {
	return typeAt(checker, source)
		.getProperties()
		.map((property) => property.name);
}

function writeTarget(node: Node): Expression | undefined {
	if (isBinaryExpression(node) && node.operatorToken.kind >= SyntaxKind.EqualsToken && node.operatorToken.kind <= SyntaxKind.CaretEqualsToken) {
		return node.left;
	}
	if (
		(isPrefixUnaryExpression(node) || isPostfixUnaryExpression(node))
		&& (node.operator === SyntaxKind.PlusPlusToken || node.operator === SyntaxKind.MinusMinusToken)
	) {
		return node.operand;
	}
	return isDeleteExpression(node) ? node.expression : undefined;
}

export function writeCandidate(node: Node): boolean {
	const target = writeTarget(node);
	return (
		(target !== undefined
			&& (isPropertyAccessExpression(target) || isElementAccessExpression(target))
			&& !constructorInitialization(node, target.expression))
		|| (isCallExpression(node)
			&& isPropertyAccessExpression(node.expression)
			&& isIdentifier(node.expression.expression)
			&& ((node.expression.expression.text === "Object" && ["assign", "defineProperty"].includes(node.expression.name.text))
				|| (node.expression.expression.text === "Reflect" && node.expression.name.text === "set")))
	);
}

function constructorInitialization(node: Node, target: Expression | undefined): boolean {
	if (target?.kind !== SyntaxKind.ThisKeyword) {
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
	const target = writeTarget(node);
	if (target === undefined || !(isPropertyAccessExpression(target) || isElementAccessExpression(target))) {
		return undefined;
	}
	if (constructorInitialization(node, target.expression)) {
		return undefined;
	}
	const key = isPropertyAccessExpression(target) ? target.name.text : propertyName(target.argumentExpression, checker);
	return key === undefined ? undefined : overwritten(checker, target.expression, [key]);
}
