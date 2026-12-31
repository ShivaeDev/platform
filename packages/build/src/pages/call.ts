import { type CallExpression, isCallExpression, isIdentifier, type Node } from "typescript/ast";

export function pageCall(node: Node | undefined, names: ReadonlySet<string>): CallExpression | undefined {
	return node !== undefined && isCallExpression(node) && isIdentifier(node.expression) && names.has(node.expression.text) ? node : undefined;
}
