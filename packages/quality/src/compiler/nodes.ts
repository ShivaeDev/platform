import {
	type ClassLikeDeclaration,
	type Declaration,
	isClassDeclaration,
	isClassExpression,
	isFunctionLike as isFunctionLikeOrJsDoc,
	isJSDocSignature,
	type Node,
	type SignatureDeclaration,
	SyntaxKind,
} from "@typescript/native/ast";
import type { IntersectionType, Signature, Type, Symbol as TypeScriptSymbol, UnionType } from "@typescript/native/sync";

export function isClassLike(node: Node): node is ClassLikeDeclaration {
	return isClassDeclaration(node) || isClassExpression(node);
}

export function isFunctionLike(node: Node): node is SignatureDeclaration {
	return isFunctionLikeOrJsDoc(node) && !isJSDocSignature(node);
}

export function isExported(node: Node): boolean {
	return node.getModifiers()?.some(({ kind }) => kind === SyntaxKind.ExportKeyword) ?? false;
}

export function isUnionOrIntersection(type: Type): type is IntersectionType | UnionType {
	return type.isUnionType() || type.isIntersectionType();
}

// A symbol from the compiler names its declarations by file and index; resolving one fetches that file's tree.
export function declarationsOf(symbol: TypeScriptSymbol | undefined): readonly Declaration[] {
	return symbol?.declarations.flatMap((handle) => handle.resolve() ?? []) ?? [];
}

// A declaration's path is known before its file's tree is fetched, so a check that looks at a few files fetches only those. It is lower case where the file system ignores case.
export function declarationsAt(symbol: TypeScriptSymbol | undefined, accepts: (path: string) => boolean): readonly Declaration[] {
	return symbol?.declarations.filter((handle) => accepts(handle.path)).flatMap((handle) => handle.resolve() ?? []) ?? [];
}

export function declaredAt(symbol: TypeScriptSymbol | undefined, file: RegExp): boolean {
	return symbol?.declarations.some((handle) => file.test(handle.path)) ?? false;
}

export function signatureDeclaration(signature: Signature | undefined): SignatureDeclaration | undefined {
	const declaration = signature?.declaration?.resolve();
	return declaration !== undefined && isFunctionLike(declaration) ? declaration : undefined;
}
