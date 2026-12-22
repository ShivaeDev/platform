import {
	isArrowFunction,
	isCallExpression,
	isConditionalExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isParenthesizedExpression,
	isVariableDeclaration,
	type Node,
} from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { effectName } from "#rules/effect/failureOperations.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";

function success(checker: Checker, node: Node, seen: Set<TypeScriptSymbol>): boolean {
	if (isParenthesizedExpression(node)) {
		return success(checker, node.expression, seen);
	}
	if (isConditionalExpression(node)) {
		return success(checker, node.whenTrue, new Set(seen)) && success(checker, node.whenFalse, new Set(seen));
	}
	if (isIdentifier(node)) {
		const symbol = symbolAt(checker, node);
		if (symbol !== undefined && !seen.has(symbol)) {
			seen.add(symbol);
			const declaration = symbol.valueDeclaration?.resolve();
			if (declaration !== undefined && isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
				return success(checker, declaration.initializer, seen);
			}
		}
	}
	return effectName(checker, isCallExpression(node) ? node.expression : node) === (isCallExpression(node) ? "succeed" : "void");
}

export function successRecovery(checker: Checker, handler: Node, seen = new Set<TypeScriptSymbol>()): boolean {
	if (isArrowFunction(handler) || isFunctionExpression(handler) || isFunctionDeclaration(handler)) {
		const values = returnValues(handler);
		return values.length > 0 && values.every((value) => value !== undefined && success(checker, value, new Set()));
	}
	if (effectName(checker, handler) === "succeed") {
		return true;
	}
	const symbol = symbolAt(checker, handler);
	if (symbol === undefined || seen.has(symbol)) {
		return false;
	}
	seen.add(symbol);
	return declarationsOf(symbol).some((declaration) => {
		if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
			return successRecovery(checker, declaration.initializer, seen);
		}
		return isFunctionDeclaration(declaration) && successRecovery(checker, declaration, seen);
	});
}

function mentions(checker: Checker, node: Node, symbol: TypeScriptSymbol): boolean {
	if (isIdentifier(node) && symbolAt(checker, node) === symbol) {
		return true;
	}
	return node.forEachChild((child) => mentions(checker, child, symbol) || undefined) ?? false;
}

function derivesFrom(checker: Checker, value: Node, error: TypeScriptSymbol): boolean {
	if (isParenthesizedExpression(value)) {
		return derivesFrom(checker, value.expression, error);
	}
	if (isConditionalExpression(value)) {
		return derivesFrom(checker, value.whenTrue, error) && derivesFrom(checker, value.whenFalse, error);
	}
	return isCallExpression(value) && value.arguments.some((argument) => mentions(checker, argument, error));
}

export function translatesFailure(checker: Checker, handler: Node): boolean {
	if (!(isArrowFunction(handler) || isFunctionExpression(handler))) {
		return false;
	}
	const name = handler.parameters[0]?.name;
	const error = name !== undefined && isIdentifier(name) ? symbolAt(checker, name) : undefined;
	return error !== undefined && returnValues(handler).every((value) => value !== undefined && derivesFrom(checker, value, error));
}
