import {
	type Expression,
	isArrayLiteralExpression,
	isBooleanLiteral,
	isCallExpression,
	isForOfStatement,
	isIdentifier,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	isVariableDeclaration,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { nodesWhere, unwrapped } from "#rules/stories/syntax.ts";

const SYSTEMS: ReadonlySet<string> = new Set(["Android", "iOS"]);

function iterated(node: Node): Expression | undefined {
	if (isForOfStatement(node)) {
		return node.expression;
	}
	return isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.name.text === "forEach"
		? node.expression.expression
		: undefined;
}

function declared(node: Expression, tree: SourceFile): Expression {
	const value = unwrapped(node);
	const constant = isIdentifier(value)
		? nodesWhere(tree, isVariableDeclaration).find(({ initializer, name }) => initializer !== undefined && name.getText(tree) === value.text)
		: undefined;
	return constant?.initializer === undefined ? value : unwrapped(constant.initializer);
}

function namesSystem(node: Node): boolean {
	return (isStringLiteralLikeNode(node) && SYSTEMS.has(node.text)) || node.forEachChild(namesSystem) === true;
}

// Rows that another module gives are data to walk through, and the two phone systems are two real engines.
function writtenRows(node: Expression, tree: SourceFile): string | undefined {
	const rows = declared(node, tree);
	if (!isArrayLiteralExpression(rows) || rows.elements.every(isBooleanLiteral) || namesSystem(rows)) {
		return undefined;
	}
	return rows.getText(tree).replaceAll(/\s+/gu, " ");
}

function rowsAround(story: Node, tree: SourceFile): readonly string[] {
	const rows: string[] = [];
	for (let node = story.parent; node !== undefined; node = node.parent) {
		const values = iterated(node);
		const written = values === undefined ? undefined : writtenRows(values, tree);
		if (written !== undefined) {
			rows.push(written);
		}
	}
	return rows;
}

// The first story of each list of rows that runs through a second story or against a second list.
export function crossedLoops(tree: SourceFile, stories: readonly Node[]): readonly Node[] {
	const looped = stories.map((story) => ({ rows: rowsAround(story, tree), story })).filter(({ rows }) => rows.length > 0);
	const first = new Map<string | undefined, Node>();
	for (const { rows, story } of looped) {
		const outer = rows.at(-1);
		const crossed = rows.length > 1 || looped.some((other) => other.story !== story && other.rows.some((list) => rows.includes(list)));
		if (crossed && !first.has(outer)) {
			first.set(outer, story);
		}
	}
	return [...first.values()];
}
