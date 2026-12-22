import { isImportDeclaration, isStringLiteral, type Node } from "@typescript/native/ast";

export function importFrom(node: Node): string | undefined {
	for (let current: Node | undefined = node; current !== undefined; current = current.parent) {
		if (isImportDeclaration(current) && isStringLiteral(current.moduleSpecifier)) {
			return current.moduleSpecifier.text;
		}
	}
	return undefined;
}
