import {
	type CallExpression,
	type Expression,
	isIdentifier,
	isImportSpecifier,
	isNamespaceImport,
	isPropertyAccessExpression,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { importFrom } from "#rules/stories/importOrigin.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

const MATCHERS = new Set(["any", "anything", "arrayContaining", "objectContaining", "stringContaining", "stringMatching"]);

function importedExpect(node: Expression, checker: Checker): boolean {
	const value = unwrapped(node);
	if (isPropertyAccessExpression(value) && value.name.text === "not") {
		return importedExpect(value.expression, checker);
	}
	const namespace = isPropertyAccessExpression(value) && value.name.text === "expect";
	const receiver = namespace ? value.expression : value;
	if (!isIdentifier(receiver)) {
		return false;
	}
	return (
		declarationsOf(symbolAt(checker, receiver)).some((declaration) => {
			const from = importFrom(declaration);
			return (
				(from === "vitest" || from === "@effect/vitest")
				&& (namespace
					? isNamespaceImport(declaration)
					: isImportSpecifier(declaration) && (declaration.propertyName ?? declaration.name).text === "expect")
			);
		}) === true
	);
}

export function asymmetricMatcher(call: CallExpression, checker: Checker): boolean {
	const target = unwrapped(call.expression);
	return isPropertyAccessExpression(target) && MATCHERS.has(target.name.text) && importedExpect(target.expression, checker);
}
