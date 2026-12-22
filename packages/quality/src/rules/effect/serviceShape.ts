import {
	type Declaration,
	isCallExpression,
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

const known = new WeakMap<SourceFile, ReadonlySet<string>>();

function shapeArgument(node: Node): TypeNode | undefined {
	if (isCallExpression(node)) {
		return isPropertyAccessExpression(node.expression) && SHAPED.has(node.expression.name.text) ? node.typeArguments?.at(-1) : undefined;
	}
	const type = isVariableDeclaration(node) ? node.type : undefined;
	return type !== undefined && isTypeReferenceNode(type) && isQualifiedName(type.typeName) && SHAPED.has(type.typeName.right.text)
		? type.typeArguments?.at(-1)
		: undefined;
}

function shapesIn(source: SourceFile): ReadonlySet<string> {
	const names = new Set<string>();
	function visit(node: Node): void {
		const shape = shapeArgument(node);
		if (shape !== undefined && isTypeReferenceNode(shape) && isIdentifier(shape.typeName)) {
			names.add(shape.typeName.text);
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

// The names a file's own services use as their shape. An alias of a value's type, such as a schema's, is data.
export function serviceShape(declaration: Declaration): boolean {
	if (isTypeLiteralNode(declaration)) {
		return shapeArgument(declaration.parent) === declaration;
	}
	if (!(isInterfaceDeclaration(declaration) || (isTypeAliasDeclaration(declaration) && !isTypeQueryNode(declaration.type)))) {
		return false;
	}
	const source = declaration.getSourceFile();
	const names = known.get(source) ?? shapesIn(source);
	known.set(source, names);
	return names.has(declaration.name.text);
}
