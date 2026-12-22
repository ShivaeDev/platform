import { type Expression, isBlock, isReturnStatement, type Node, type SignatureDeclaration } from "@typescript/native/ast";
import { isFunctionLike } from "#compiler/nodes.ts";

export function returnValues(declaration: SignatureDeclaration | undefined): readonly (Expression | undefined)[] {
	const body = declaration !== undefined && "body" in declaration ? declaration.body : undefined;
	if (body === undefined) {
		return [];
	}
	if (!isBlock(body)) {
		return [body];
	}
	const values: (Expression | undefined)[] = [];
	function visit(node: Node): void {
		if (isFunctionLike(node)) {
			return;
		}
		if (isReturnStatement(node)) {
			values.push(node.expression);
			return;
		}
		node.forEachChild(visit);
	}
	visit(body);
	return values;
}
