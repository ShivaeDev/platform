import {
	type Expression,
	isIdentifier,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isVariableDeclaration,
	type SignatureDeclaration,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import { symbolAt, valueAt } from "#compiler/symbols.ts";
import { trace } from "#compiler/trace.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

// The function a story hands to the kit, written in place or kept under a name.
export function storyBody(body: Expression, checker: Checker): SignatureDeclaration | undefined {
	return trace<SignatureDeclaration>(checker, (node, from) => {
		if (isFunctionLike(node)) {
			return node;
		}
		if ((isVariableDeclaration(node) || isPropertyAssignment(node)) && node.initializer !== undefined) {
			return from.node(unwrapped(node.initializer));
		}
		if (isShorthandPropertyAssignment(node)) {
			return from.symbol(valueAt(checker, node.name));
		}
		const name = isPropertyAccessExpression(node) ? node.name : node;
		return isIdentifier(name) ? from.symbol(symbolAt(checker, name)) : undefined;
	}).node(unwrapped(body));
}
