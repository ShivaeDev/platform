import {
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isMethodDeclaration,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker, Signature } from "@typescript/native/sync";
import { frameworkCallback } from "#ts7/frameworkCallback.ts";

export function localFunctions(sources: readonly SourceFile[], checker: Checker, parameters: (signature: Signature) => void): void {
	const local = new Set(sources);
	function visit(node: Node): void {
		if (
			(isFunctionDeclaration(node) || isFunctionExpression(node) || isArrowFunction(node) || isMethodDeclaration(node))
			&& node.parameters.length > 0
			&& !frameworkCallback(checker, node, local)
		) {
			const signature = checker.getSignatureFromDeclaration(node);
			if (signature !== undefined) {
				parameters(signature);
			}
		}
		node.forEachChild(visit);
	}
	for (const source of sources) {
		visit(source);
	}
}
