import {
	type ArrowFunction,
	type FunctionDeclaration,
	type FunctionExpression,
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	type Node,
	type SourceFile,
} from "typescript/ast";

// Names, literals and keywords: about four lines. Among shorter functions, sort callbacks and the like are the same by chance.
export const LEAST_WORDS = 20;

export type WrittenFunction = ArrowFunction | FunctionDeclaration | FunctionExpression;

function isWrittenFunction(node: Node): node is WrittenFunction {
	return isArrowFunction(node) || isFunctionDeclaration(node) || isFunctionExpression(node);
}

// Passing over what is too short to hold enough words spares most nodes of the compiler's trees.
export function longFunctions(tree: SourceFile): readonly WrittenFunction[] {
	const found: WrittenFunction[] = [];
	function visit(node: Node): void {
		if (node.end - node.pos < LEAST_WORDS * 2) {
			return;
		}
		if (isWrittenFunction(node)) {
			found.push(node);
		}
		node.forEachChild(visit);
	}
	tree.forEachChild(visit);
	return found;
}
