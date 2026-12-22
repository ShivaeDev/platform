import {
	isAsExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	isVariableStatement,
	type Node,
	NodeFlags,
	type SourceFile,
} from "@typescript/native/ast";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";

function constantOrigins(source: SourceFile, origins: Map<string, string>): void {
	for (const statement of source.statements) {
		if (!isVariableStatement(statement) || (statement.declarationList.flags & NodeFlags.Const) === 0) {
			continue;
		}
		for (const declaration of statement.declarationList.declarations) {
			if (!isIdentifier(declaration.name) || declaration.initializer === undefined) {
				continue;
			}
			const origin = originOf(declaration.initializer, origins);
			if (origin !== undefined) {
				origins.set(declaration.name.text, origin);
			}
		}
	}
}

export function importOrigins(source: SourceFile): ReadonlyMap<string, string> {
	const origins = new Map([...importBindings(source)].map(([name, binding]) => [name, binding.module]));
	constantOrigins(source, origins);
	return origins;
}

export function originOf(node: Node, origins: ReadonlyMap<string, string>): string | undefined {
	if (isParenthesizedExpression(node) || isAsExpression(node) || isSatisfiesExpression(node)) {
		return originOf(node.expression, origins);
	}
	if (isIdentifier(node)) {
		return origins.get(node.text);
	}
	if (isPropertyAccessExpression(node)) {
		return originOf(node.expression, origins);
	}
	return undefined;
}
