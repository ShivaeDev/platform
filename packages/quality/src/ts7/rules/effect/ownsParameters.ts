import {
	type Identifier,
	isBindingElement,
	isIdentifier,
	isParameterDeclaration,
	isPropertyAccessExpression,
	isShorthandPropertyAssignment,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";

function declaredName(node: Identifier): boolean {
	const parent = node.parent;
	if (isBindingElement(parent)) {
		return parent.name === node || parent.propertyName === node;
	}
	return "name" in parent && parent.name === node && !isPropertyAccessExpression(parent) && !isShorthandPropertyAssignment(parent);
}

export function ownsParameters(checker: Checker, local: ReadonlySet<SourceFile>) {
	const known = new Map<Node, boolean>();
	return (root: Node): boolean => {
		const previous = known.get(root);
		if (previous !== undefined) {
			return previous;
		}
		const seen = new Set<Node>();
		function reference(node: Identifier): boolean {
			const symbol = isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : symbolAt(checker, node);
			if (symbol === undefined) {
				return false;
			}
			const target = targetOf(checker, symbol);
			return declarationsOf(target).some((declaration) => local.has(declaration.getSourceFile()) && visit(declaration));
		}
		function visit(node: Node): boolean {
			if (seen.has(node)) {
				return false;
			}
			seen.add(node);
			if (isParameterDeclaration(node)) {
				return local.has(node.getSourceFile());
			}
			if (isIdentifier(node) && !declaredName(node) && reference(node)) {
				return true;
			}
			return node.forEachChild(visit) ?? false;
		}
		const result = visit(root);
		known.set(root, result);
		return result;
	};
}
