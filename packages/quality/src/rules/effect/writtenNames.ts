import type { Declaration, Node, TypeNode } from "@typescript/native/ast";
import * as is from "@typescript/native/ast";

export interface WrittenName {
	readonly name: Node;
	readonly type: TypeNode;
}

// Types that stand for the service their argument names, as in `Context.Service.Shape<typeof Store>`.
const UNWRAPPED = new Set(["Shape", "Success"]);

function named(node: TypeNode, name: Node): readonly WrittenName[] {
	return [{ name: is.isQualifiedName(name) ? name.right : name, type: node }];
}

function propertyNames(members: Iterable<Node>): readonly WrittenName[] {
	return [...members].flatMap((member) => (is.isPropertySignatureDeclaration(member) && member.type !== undefined ? writtenNames(member.type) : []));
}

function innerTypes(node: TypeNode): readonly TypeNode[] {
	if (is.isUnionTypeNode(node) || is.isIntersectionTypeNode(node)) {
		return [...node.types];
	}
	if (is.isArrayTypeNode(node)) {
		return [node.elementType];
	}
	if (is.isIndexedAccessTypeNode(node)) {
		return node.indexType.getText() === '"Service"' ? [node.objectType] : [];
	}
	return is.isParenthesizedTypeNode(node) || (is.isTypeOperatorNode(node) && node.operator === is.SyntaxKind.ReadonlyKeyword) ? [node.type] : [];
}

// The names a written type stands for: its own, those of its parts and properties, and the owner in `typeof Store.Service` and `Store["Service"]`.
export function writtenNames(node: TypeNode): readonly WrittenName[] {
	if (is.isTypeReferenceNode(node)) {
		const name = node.typeName;
		return is.isQualifiedName(name) && UNWRAPPED.has(name.right.text) ? (node.typeArguments ?? []).flatMap(writtenNames) : named(node, name);
	}
	if (is.isTypeQueryNode(node)) {
		const name = node.exprName;
		return named(node, is.isQualifiedName(name) && name.right.text === "Service" ? name.left : name);
	}
	return is.isTypeLiteralNode(node) ? propertyNames(node.members) : innerTypes(node).flatMap(writtenNames);
}

export function declaredNames(declaration: Declaration): readonly WrittenName[] {
	if (is.isInterfaceDeclaration(declaration)) {
		return propertyNames(declaration.members);
	}
	if (is.isTypeAliasDeclaration(declaration)) {
		return writtenNames(declaration.type);
	}
	return is.isTypeParameterDeclaration(declaration) && declaration.constraint !== undefined ? writtenNames(declaration.constraint) : [];
}
