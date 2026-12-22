import {
	isCallExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";

export interface MockSite {
	readonly method: string;
	readonly node: Node;
	readonly specifier: string;
}

const MOCKS = /\bvi\s*\.\s*(?:doMock|doUnmock|importActual|importMock|mock|unmock)\b/u;

// Vitest loads or replaces a module that a string names, which is no import to the compiler.
export function mockSites(tree: SourceFile): readonly MockSite[] {
	const sites: MockSite[] = [];
	function visit(node: Node): void {
		if (isCallExpression(node) && isPropertyAccessExpression(node.expression)) {
			const { expression, name } = node.expression;
			const [argument] = node.arguments;
			if (isIdentifier(expression) && argument !== undefined && isStringLiteralLikeNode(argument) && MOCKS.test(`${expression.text}.${name.text}`)) {
				sites.push({ method: name.text, node: argument, specifier: argument.text });
			}
		}
		node.forEachChild(visit);
	}
	if (MOCKS.test(tree.text)) {
		visit(tree);
	}
	return sites;
}
