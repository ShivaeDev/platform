import { isIdentifier, isPropertyAccessExpression, type SourceFile as Tree } from "typescript/ast";
import type { Checker } from "typescript/sync";
import { lineOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const LIBRARY = /(?:^|\/)lib\.[\w.-]+\.d\.ts$/u;

// A kit may well have a readout called `document`, so only the browser's own counts.
export function pageReads(tree: Tree | undefined, checker: Checker): readonly number[] {
	if (tree === undefined) {
		return [];
	}
	return nodesWhere(tree, isPropertyAccessExpression)
		.filter(
			({ expression }) =>
				isIdentifier(expression)
				&& expression.text === "document"
				&& (symbolAt(checker, expression)?.declarations ?? []).every(({ path }) => LIBRARY.test(path)),
		)
		.map((node) => lineOf(tree, node));
}
