import {
	type Declaration,
	type Expression,
	isFunctionDeclaration,
	isMethodDeclaration,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isShorthandPropertyAssignment,
	isVariableDeclaration,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker, Type, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { propertyOf, symbolAt, targetOf, typeOf } from "#compiler/symbols.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { unwrapExpression } from "#ts7/serviceAssemblySyntax.ts";

const EFFECT = /\/effect\/(?:src|dist(?:\/dts)?)\/Effect\.(?:d\.)?ts$/iu;

export function effectApi(checker: Checker, node: Node, name: string): boolean {
	if (isParenthesizedExpression(node)) {
		return effectApi(checker, node.expression, name);
	}
	if (isPropertyAccessExpression(node) && node.name.text !== name) {
		return false;
	}
	const reference = boundaryReference(checker, node);
	if (reference === `effect.Effect.${name}` || reference === `effect/Effect.${name}`) {
		return true;
	}
	const target = referred(checker, node);
	return (
		target?.name === name
		&& target.declarations.some(
			({ kind, path }) => (kind === SyntaxKind.VariableDeclaration || kind === SyntaxKind.FunctionDeclaration) && EFFECT.test(path),
		)
	);
}

function referred(checker: Checker, node: Node): TypeScriptSymbol | undefined {
	const symbol = isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : symbolAt(checker, node);
	return symbol === undefined ? undefined : targetOf(checker, symbol);
}

export function declarationOf(checker: Checker, node: Node): Declaration | undefined {
	const target = referred(checker, node);
	return target?.valueDeclaration?.resolve() ?? declarationsOf(target)[0];
}

export function resolvedValue(checker: Checker, expression: Expression, seen = new Set<Node>()): Node {
	const value = unwrapExpression(expression);
	if (seen.has(value)) {
		return value;
	}
	seen.add(value);
	const declaration = declarationOf(checker, value);
	if (declaration !== undefined && isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
		return resolvedValue(checker, declaration.initializer, seen);
	}
	return declaration !== undefined && (isFunctionDeclaration(declaration) || isMethodDeclaration(declaration)) ? declaration : value;
}

export function effectSuccess(checker: Checker, type: Type): Type | undefined {
	const brand = propertyOf(type, "~effect/Effect");
	const success = brand === undefined ? undefined : typeOf(checker, brand).getProperty("_A");
	return success === undefined ? undefined : typeOf(checker, success).getCallSignatures()[0]?.getReturnType();
}
