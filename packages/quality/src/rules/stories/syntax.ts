import {
	type Expression,
	isAsExpression,
	isElementAccessExpression,
	isNonNullExpression,
	isNumericLiteral,
	isParenthesizedExpression,
	isPrefixUnaryExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	isStringLiteralLikeNode,
	type Node,
	SyntaxKind,
	type SourceFile as TypeScriptSourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { Finding, SourceFile } from "#rule.ts";

export function unwrapped(node: Expression): Expression {
	return isParenthesizedExpression(node) || isAsExpression(node) || isSatisfiesExpression(node) || isNonNullExpression(node)
		? unwrapped(node.expression)
		: node;
}

export function unparenthesized(node: Expression): Expression {
	return isParenthesizedExpression(node) ? unparenthesized(node.expression) : node;
}

export function memberName(node: Expression): string | undefined {
	const value = unwrapped(node);
	if (isPropertyAccessExpression(value)) {
		return value.name.text;
	}
	return isElementAccessExpression(value) && isStringLiteralLikeNode(value.argumentExpression) ? value.argumentExpression.text : undefined;
}

export function numericValue(node: Expression): number | undefined {
	const value = unwrapped(node);
	if (isNumericLiteral(value)) {
		return Number(value.text);
	}
	if (isPrefixUnaryExpression(value) && (value.operator === SyntaxKind.MinusToken || value.operator === SyntaxKind.PlusToken)) {
		const operand = numericValue(value.operand);
		return operand === undefined ? undefined : operand * (value.operator === SyntaxKind.MinusToken ? -1 : 1);
	}
	return undefined;
}

export function nodesWhere<TNode extends Node>(source: TypeScriptSourceFile, accepts: (node: Node) => node is TNode): readonly TNode[];
export function nodesWhere(source: TypeScriptSourceFile, accepts: (node: Node) => boolean): readonly Node[];
export function nodesWhere(source: TypeScriptSourceFile, accepts: (node: Node) => boolean): readonly Node[] {
	const found: Node[] = [];
	function visit(node: Node): void {
		if (accepts(node)) {
			found.push(node);
		}
		node.forEachChild(visit);
	}
	visit(source);
	return found;
}

export const syntaxFindings = Effect.fn("Syntax.syntaxFindings")(function* (
	files: readonly SourceFile[],
	select: (source: TypeScriptSourceFile) => readonly Node[],
	message: string,
) {
	const compiler = yield* Compiler;
	return [...(yield* compiler.sourceTrees(files))].flatMap(([file, source]) =>
		select(source).map((node): Finding => ({ file: file.path, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, message })),
	);
});
