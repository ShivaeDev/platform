import {
	isArrowFunction,
	isAsExpression,
	isBlock,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isMethodDeclaration,
	isNumericLiteral,
	isPropertyAccessExpression,
	isStringLiteral,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "typescript/ast";
import { nodesWhere } from "#rules/stories/syntax.ts";

function handlesRejection({ parent }: Node): boolean {
	return isCallExpression(parent) && isPropertyAccessExpression(parent.expression) && parent.expression.name.text === "catch";
}

function emptyFunction(node: Node): boolean {
	const { parent } = node;
	return (
		isBlock(node)
		&& !handlesRejection(parent)
		&& (isArrowFunction(parent) || isFunctionDeclaration(parent) || isFunctionExpression(parent) || isMethodDeclaration(parent))
	);
}

function widenedLiteral(node: Node): boolean {
	return (
		isAsExpression(node)
		&& ((isStringLiteral(node.expression) && node.type.kind === SyntaxKind.StringKeyword)
			|| (isNumericLiteral(node.expression) && node.type.kind === SyntaxKind.NumberKeyword))
	);
}

// Biome refuses these because they look like mistakes. Each value lists where the code in a file cannot be one.
export const harmlessPlaces: Readonly<Record<string, (tree: SourceFile) => readonly number[]>> = {
	"lint/nursery/noUnsafeTypeAssertion": (tree) =>
		nodesWhere(tree, isAsExpression)
			.filter(widenedLiteral)
			.map(({ expression }) => tree.text.indexOf("as", expression.getEnd())),
	"lint/suspicious/noEmptyBlockStatements": (tree) => nodesWhere(tree, emptyFunction).map((block) => block.getStart(tree)),
};
