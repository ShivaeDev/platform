import ts from "typescript";
import { defineRule, type Finding } from "#rule.ts";
import { parse } from "#rules/parse.ts";

const MESSAGE =
	"This expression decides what to show. Extract a component that receives the data, decides with an if and an early return, and returns null when there is nothing to show.";

const LOGICAL: ReadonlySet<ts.SyntaxKind> = new Set([
	ts.SyntaxKind.AmpersandAmpersandToken,
	ts.SyntaxKind.BarBarToken,
	ts.SyntaxKind.QuestionQuestionToken,
]);

function results(node: ts.Node): readonly ts.Node[] {
	if (ts.isParenthesizedExpression(node)) {
		return [node.expression];
	}
	if (ts.isConditionalExpression(node)) {
		return [node.whenTrue, node.whenFalse];
	}
	return ts.isBinaryExpression(node) && LOGICAL.has(node.operatorToken.kind) ? [node.right] : [];
}

function isJsx(node: ts.Node): boolean {
	return ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node) || results(node).some(isJsx);
}

function isPlainLiteral(node: ts.Node): boolean {
	return ts.isStringLiteral(node) || ts.isNumericLiteral(node);
}

function fillsJsxChild(node: ts.Node): boolean {
	const { parent } = node;
	return results(parent).includes(node) ? fillsJsxChild(parent) : ts.isJsxExpression(parent) && !ts.isJsxAttribute(parent.parent);
}

function decidesWhatShows(node: ts.Node): boolean {
	if (ts.isConditionalExpression(node)) {
		return isJsx(node) || (fillsJsxChild(node) && !results(node).every(isPlainLiteral));
	}
	if (!ts.isBinaryExpression(node)) {
		return false;
	}
	switch (node.operatorToken.kind) {
		case ts.SyntaxKind.AmpersandAmpersandToken:
			return isJsx(node) || fillsJsxChild(node);
		case ts.SyntaxKind.EqualsToken:
			return ts.isIdentifier(node.left) && isJsx(node.right);
		default:
			return isJsx(node);
	}
}

export const jsxConditionals = defineRule({
	check: ({ sources }) =>
		sources.flatMap((file) => {
			const source = parse(file);
			const findings: Finding[] = [];
			function visit(node: ts.Node): void {
				if (source !== undefined && decidesWhatShows(node)) {
					findings.push({
						file: file.path,
						line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
						message: MESSAGE,
					});
				}
				ts.forEachChild(node, visit);
			}
			if (source !== undefined) {
				visit(source);
			}
			return findings;
		}),
	description:
		"A ternary, &&, || or ?? never has JSX as one of its results, and no assignment gives a variable JSX. In a JSX child, && and a ternary between computed values are reported too.",
	id: "react/jsx-conditionals",
	registrable: false,
});
