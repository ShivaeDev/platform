import {
	isArrowFunction,
	isAsExpression,
	isBlock,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isJsxAttribute,
	isJsxOpeningElement,
	isJsxSelfClosingElement,
	isMethodDeclaration,
	isNumericLiteral,
	isPropertyAccessExpression,
	isStringLiteral,
	isVariableDeclaration,
	type JsxOpeningElement,
	type JsxSelfClosingElement,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "typescript/ast";
import { isFunctionLike } from "#compiler/nodes.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const INTRINSIC = /^[a-z]/u;
const HOOK = /(?:^|\.)use[A-Z]\w*$/u;
const REFERS_TO_ID = /^(?:htmlFor|aria-[a-z]+)$/u;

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

function isElement(node: Node): node is JsxOpeningElement | JsxSelfClosingElement {
	return isJsxOpeningElement(node) || isJsxSelfClosingElement(node);
}

function attributeText(node: Node, named: (name: string) => boolean): string | undefined {
	return isJsxAttribute(node)
		&& isIdentifier(node.name)
		&& named(node.name.text)
		&& node.initializer !== undefined
		&& isStringLiteral(node.initializer)
		? node.initializer.text
		: undefined;
}

function componentIds(tree: SourceFile): readonly number[] {
	const labelled = new Set(nodesWhere(tree, isJsxAttribute).map((attribute) => attributeText(attribute, (name) => REFERS_TO_ID.test(name))));
	return nodesWhere(tree, isElement)
		.filter(({ attributes, tagName }) => {
			const id = attributes.properties.map((attribute) => attributeText(attribute, (name) => name === "id")).find((text) => text !== undefined);
			return !(INTRINSIC.test(tagName.getText(tree)) && isIdentifier(tagName)) && id !== undefined && !labelled.has(id);
		})
		.map((element) => element.getStart(tree));
}

// React calls the same hooks on every render, so a hook cannot move below an early return.
function callsHook(node: Node): boolean {
	return !isFunctionLike(node) && ((isCallExpression(node) && HOOK.test(calledName(node) ?? "")) || node.forEachChild(callsHook) === true);
}

// Biome refuses these because they look like mistakes. Each value lists where the code in a file cannot be one.
export const harmlessPlaces: Readonly<Record<string, (tree: SourceFile) => readonly number[]>> = {
	"lint/correctness/useUniqueElementIds": componentIds,
	"lint/nursery/noDeclarationsBeforeEarlyExit": (tree) =>
		nodesWhere(tree, isVariableDeclaration)
			.filter(({ initializer }) => initializer !== undefined && callsHook(initializer))
			.map(({ name }) => name.getStart(tree)),
	"lint/nursery/noUnsafeTypeAssertion": (tree) =>
		nodesWhere(tree, isAsExpression)
			.filter(widenedLiteral)
			.map(({ expression }) => tree.text.indexOf("as", expression.getEnd())),
	"lint/suspicious/noEmptyBlockStatements": (tree) => nodesWhere(tree, emptyFunction).map((block) => block.getStart(tree)),
};
