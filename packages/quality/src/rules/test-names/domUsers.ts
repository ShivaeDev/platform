import { isIdentifier, isImportDeclaration, isPropertyAccessExpression, isStringLiteral, type Node } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { readModules } from "#compiler/readModules.ts";
import { symbolAt } from "#compiler/symbols.ts";
import type { SourceFile } from "#rule.ts";

const DOM_GLOBALS: ReadonlySet<string> = new Set(["document", "window"]);

const TESTING_LIBRARY = "@testing-library/";

const MAY_USE_DOM = /\b(?:document|window)\s*\??\.|@testing-library\//u;

function touchesDom(node: Node, checker: Checker): boolean {
	if (isImportDeclaration(node) && isStringLiteral(node.moduleSpecifier)) {
		return node.moduleSpecifier.text.startsWith(TESTING_LIBRARY);
	}
	if (isPropertyAccessExpression(node) && isIdentifier(node.expression) && DOM_GLOBALS.has(node.expression.text)) {
		return (symbolAt(checker, node.expression)?.declarations ?? []).length === 0;
	}
	return node.forEachChild((child) => touchesDom(child, checker)) === true;
}

export const domUsers = Effect.fn("Tests.domUsers")(function* (files: readonly SourceFile[]) {
	const users = yield* readModules(
		files.filter(({ text }) => MAY_USE_DOM.test(text)),
		(modules, { checker }) => modules.filter(({ tree }) => touchesDom(tree, checker)).map(({ path }) => path),
	);
	return new Set(users);
});
