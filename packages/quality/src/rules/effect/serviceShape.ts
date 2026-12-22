import {
	type Declaration,
	isCallExpression,
	isClassDeclaration,
	isFunctionLike,
	isIdentifier,
	isInterfaceDeclaration,
	isPropertyAccessExpression,
	isQualifiedName,
	isTypeAliasDeclaration,
	isTypeLiteralNode,
	isTypeQueryNode,
	isTypeReferenceNode,
	isVariableDeclaration,
	type Node,
	type SourceFile,
	type TypeNode,
} from "@typescript/native/ast";
import { inTestSupport } from "#naming/unsafeFolders.ts";

const SHAPED = new Set(["Service", "ServiceClass"]);
// Effect names a service's shape after its key, so a shape under another name, such as TimeZone, is data.
const EFFECT = /\/effect\/(?:src|dist)\//u;

const known = new WeakMap<SourceFile, ReadonlyMap<string, string>>();

function shapeArgument(node: Node): TypeNode | undefined {
	if (isCallExpression(node)) {
		return isPropertyAccessExpression(node.expression) && SHAPED.has(node.expression.name.text) ? node.typeArguments?.at(-1) : undefined;
	}
	const type = isVariableDeclaration(node) ? node.type : undefined;
	return type !== undefined && isTypeReferenceNode(type) && isQualifiedName(type.typeName) && SHAPED.has(type.typeName.right.text)
		? type.typeArguments?.at(-1)
		: undefined;
}

function ownerOf(node: Node): string {
	const declaration = isClassDeclaration(node) || isVariableDeclaration(node) ? node : undefined;
	return declaration?.name?.getText() ?? (node.parent === undefined ? "" : ownerOf(node.parent));
}

function shapesIn(source: SourceFile): ReadonlyMap<string, string> {
	const names = new Map<string, string>();
	function visit(node: Node): void {
		const shape = shapeArgument(node);
		if (shape !== undefined && isTypeReferenceNode(shape) && isIdentifier(shape.typeName)) {
			names.set(shape.typeName.text, ownerOf(node));
		}
		if (!isFunctionLike(node)) {
			node.forEachChild(visit);
		}
	}
	if (!(inTestSupport(source.fileName) || EFFECT.test(source.fileName))) {
		visit(source);
	}
	return names;
}

// The service that uses the declared type as its shape, looked for in the file of the type. An alias of a value's type, such as a schema's, is data.
export function shapeOwner(declaration: Declaration): string | undefined {
	if (isTypeLiteralNode(declaration)) {
		return shapeArgument(declaration.parent) === declaration ? ownerOf(declaration) : undefined;
	}
	if (!(isInterfaceDeclaration(declaration) || (isTypeAliasDeclaration(declaration) && !isTypeQueryNode(declaration.type)))) {
		return undefined;
	}
	const source = declaration.getSourceFile();
	const names = known.get(source) ?? shapesIn(source);
	known.set(source, names);
	return names.get(declaration.name.text);
}

export function serviceShape(declaration: Declaration): boolean {
	return shapeOwner(declaration) !== undefined;
}
