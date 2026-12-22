import {
	isCallExpression,
	isClassDeclaration,
	isIdentifier,
	isImportSpecifier,
	isNamespaceImport,
	isPropertyAccessExpression,
	isQualifiedName,
	isTypeReferenceNode,
	isVariableDeclaration,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { SERVICE_NAMES } from "#ts7/rules/effect/serviceOrigin.ts";

function nameOf(node: Node): Node | undefined {
	if (isCallExpression(node)) {
		const callee = node.expression;
		return isPropertyAccessExpression(callee) && SERVICE_NAMES.has(callee.name.text) ? callee.name : callee;
	}
	if (isTypeReferenceNode(node)) {
		return isQualifiedName(node.typeName) ? node.typeName.right : node.typeName;
	}
	return isImportSpecifier(node) || isNamespaceImport(node) || isClassDeclaration(node) || isVariableDeclaration(node) ? node.name : undefined;
}

// The names whose symbols the service catalog asks for.
export function serviceNames(source: SourceFile): readonly Node[] {
	const names: Node[] = [];
	function visit(node: Node): void {
		const name = nameOf(node);
		if (name !== undefined && isIdentifier(name)) {
			names.push(name);
		}
		node.forEachChild(visit);
	}
	visit(source);
	return names;
}
