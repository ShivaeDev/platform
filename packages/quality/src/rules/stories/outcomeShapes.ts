import {
	type Expression,
	isAsExpression,
	isCallExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isQualifiedName,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { bindsModule } from "#rules/stories/bindsModule.ts";
import type { ImportBinding } from "#ts7/rules/stories/importBindings.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

const SHAPES = ["Exit", "Cause", "Result"];

export function shapeModule(node: Expression, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	const value = unwrapped(node);
	return isIdentifier(value) && SHAPES.some((shape) => bindsModule(bindings.get(value.text), shape, ["effect"]));
}

function shapeType(node: Node | undefined, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	if (node === undefined) {
		return false;
	}
	if (isQualifiedName(node) && isIdentifier(node.left) && shapeModule(node.left, bindings)) {
		return true;
	}
	return node.forEachChild((child) => shapeType(child, bindings)) === true;
}

export function internalValue(
	expression: Expression,
	bindings: ReadonlyMap<string, ImportBinding>,
	checker: Checker,
	seen = new Set<Node>(),
): boolean {
	const value = unwrapped(expression);
	if (seen.has(value)) {
		return false;
	}
	seen.add(value);
	if (isYieldExpression(value) && value.expression !== undefined) {
		return internalValue(value.expression, bindings, checker, seen);
	}
	if (isCallExpression(value)) {
		const callee = unwrapped(value.expression);
		if (isPropertyAccessExpression(callee) && shapeModule(callee.expression, bindings)) {
			return true;
		}
		if (isPropertyAccessExpression(callee) && ["exit", "result"].includes(callee.name.text) && isIdentifier(callee.expression)) {
			return bindsModule(bindings.get(callee.expression.text), "Effect", ["effect"]);
		}
	}
	if (isAsExpression(expression) && shapeType(expression.type, bindings)) {
		return true;
	}
	if (isIdentifier(value)) {
		const declarations = declarationsOf(symbolAt(checker, value)).filter(isVariableDeclaration);
		return declarations.some(
			(declaration) =>
				shapeType(declaration.type, bindings)
				|| (declaration.initializer !== undefined && internalValue(declaration.initializer, bindings, checker, seen)),
		);
	}
	return false;
}
