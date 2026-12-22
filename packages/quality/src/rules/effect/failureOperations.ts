import {
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
} from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";

export interface FailureOperation {
	readonly name: string;
	readonly node: Node;
}

export function effectName(checker: Checker, node: Node): string | undefined {
	return /^effect(?:\.Effect|\/Effect)\.(?<name>\w+)$/u.exec(boundaryReference(checker, node) ?? "")?.groups?.name;
}

export function failureOperations(checker: Checker, node: Node, seen = new Set<TypeScriptSymbol>()): FailureOperation[] {
	if (isParenthesizedExpression(node)) {
		return failureOperations(checker, node.expression, seen);
	}
	if (isIdentifier(node)) {
		const symbol = symbolAt(checker, node);
		if (symbol !== undefined && !seen.has(symbol)) {
			seen.add(symbol);
			const declaration = symbol.valueDeclaration?.resolve();
			if (declaration !== undefined && isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
				return failureOperations(checker, declaration.initializer, seen);
			}
		}
	}
	if (isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.name.text === "pipe") {
		return [
			failureOperations(checker, node.expression.expression, seen),
			...node.arguments.map((part) => failureOperations(checker, part, new Set(seen))),
		].flat();
	}
	const name = effectName(checker, isCallExpression(node) ? node.expression : node);
	if (name === undefined) {
		return [{ name: "source", node }];
	}
	const args = isCallExpression(node) ? node.arguments : [];
	const first = args[0];
	return [...(first === undefined ? [] : failureOperations(checker, first, seen)), { name, node }];
}

function fileSystemService(checker: Checker, node: Node, seen = new Set<TypeScriptSymbol>()): boolean {
	if (/^effect(?:\.FileSystem|\/FileSystem)\.FileSystem$/u.test(boundaryReference(checker, node) ?? "")) {
		return true;
	}
	if (isYieldExpression(node) || isParenthesizedExpression(node)) {
		return node.expression !== undefined && fileSystemService(checker, node.expression, seen);
	}
	const symbol = symbolAt(checker, node);
	if (symbol === undefined || seen.has(symbol)) {
		return false;
	}
	seen.add(symbol);
	return declarationsOf(symbol).some(
		(declaration) =>
			isVariableDeclaration(declaration) && declaration.initializer !== undefined && fileSystemService(checker, declaration.initializer, seen),
	);
}

export function fileSystemCall(checker: Checker, node: Node): boolean {
	if (!isCallExpression(node)) {
		return false;
	}
	const callee = node.expression;
	return (isPropertyAccessExpression(callee) || isElementAccessExpression(callee)) && fileSystemService(checker, callee.expression);
}
