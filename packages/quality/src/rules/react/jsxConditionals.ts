import {
	isBinaryExpression,
	isConditionalExpression,
	isIdentifier,
	isJsxAttribute,
	isJsxElement,
	isJsxExpression,
	isJsxFragment,
	isJsxSelfClosingElement,
	isNumericLiteral,
	isParenthesizedExpression,
	isStringLiteral,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import { defineRule } from "#rule.ts";
import { nodesWhere, syntaxFindings } from "#ts7/rules/stories/syntax.ts";

const MAY_HOLD_JSX = /\.(?:tsx|[cm]?jsx?)$/u;

const MESSAGE =
	"This expression decides what to show. Extract a component that receives the data, decides with an if and an early return, and returns null when there is nothing to show.";

const LOGICAL: ReadonlySet<SyntaxKind> = new Set([SyntaxKind.AmpersandAmpersandToken, SyntaxKind.BarBarToken, SyntaxKind.QuestionQuestionToken]);

function results(node: Node): readonly Node[] {
	if (isParenthesizedExpression(node)) {
		return [node.expression];
	}
	if (isConditionalExpression(node)) {
		return [node.whenTrue, node.whenFalse];
	}
	return isBinaryExpression(node) && LOGICAL.has(node.operatorToken.kind) ? [node.right] : [];
}

function isJsx(node: Node): boolean {
	return isJsxElement(node) || isJsxSelfClosingElement(node) || isJsxFragment(node) || results(node).some(isJsx);
}

function isPlainLiteral(node: Node): boolean {
	return isStringLiteral(node) || isNumericLiteral(node);
}

function fillsJsxChild(node: Node): boolean {
	const { parent } = node;
	return results(parent).includes(node) ? fillsJsxChild(parent) : isJsxExpression(parent) && !isJsxAttribute(parent.parent);
}

function decidesWhatShows(node: Node): boolean {
	if (isConditionalExpression(node)) {
		return isJsx(node) || (fillsJsxChild(node) && !results(node).every(isPlainLiteral));
	}
	if (!isBinaryExpression(node)) {
		return false;
	}
	switch (node.operatorToken.kind) {
		case SyntaxKind.AmpersandAmpersandToken:
			return isJsx(node) || fillsJsxChild(node);
		case SyntaxKind.EqualsToken:
			return isIdentifier(node.left) && isJsx(node.right);
		default:
			return isJsx(node);
	}
}

export const jsxConditionals = defineRule({
	check: ({ sources }) =>
		syntaxFindings(
			sources.filter(({ path }) => MAY_HOLD_JSX.test(path)),
			(source) => nodesWhere(source, decidesWhatShows),
			MESSAGE,
		),
	description:
		"A ternary, &&, || or ?? never has JSX as one of its results, and no assignment gives a variable JSX. In a JSX child, && and a ternary between computed values are reported too.",
	id: "react/jsx-conditionals",
	registrable: false,
});
