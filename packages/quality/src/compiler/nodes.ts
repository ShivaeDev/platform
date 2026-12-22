import {
	type AccessorDeclaration,
	type ClassLikeDeclaration,
	type Declaration,
	isClassDeclaration,
	isClassExpression,
	isFunctionLike as isFunctionLikeOrJsDoc,
	isGetAccessorDeclaration,
	isJSDocSignature,
	isSetAccessorDeclaration,
	type Node,
	type SignatureDeclaration,
} from "@typescript/native/ast";
import type { IntersectionType, Signature, Type, Symbol as TypeScriptSymbol, UnionType } from "@typescript/native/sync";

export function isAccessor(node: Node): node is AccessorDeclaration {
	return isGetAccessorDeclaration(node) || isSetAccessorDeclaration(node);
}

export function isClassLike(node: Node): node is ClassLikeDeclaration {
	return isClassDeclaration(node) || isClassExpression(node);
}

export function isFunctionLike(node: Node): node is SignatureDeclaration {
	return isFunctionLikeOrJsDoc(node) && !isJSDocSignature(node);
}

export function isUnionOrIntersection(type: Type): type is IntersectionType | UnionType {
	return type.isUnionType() || type.isIntersectionType();
}

// A symbol from the compiler names its declarations by file and index; resolving one fetches that file's tree.
export function declarationsOf(symbol: TypeScriptSymbol | undefined): readonly Declaration[] {
	return symbol?.declarations.flatMap((handle) => handle.resolve() ?? []) ?? [];
}

export function signatureDeclaration(signature: Signature | undefined): SignatureDeclaration | undefined {
	const declaration = signature?.declaration?.resolve();
	return declaration !== undefined && isFunctionLike(declaration) ? declaration : undefined;
}
