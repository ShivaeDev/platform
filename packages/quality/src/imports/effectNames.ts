import {
	type ImportSpecifier,
	isExpressionWithTypeArguments,
	isIdentifier,
	isImportDeclaration,
	isImportSpecifier,
	isNamedImports,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isQualifiedName,
	isShorthandPropertyAssignment,
	isStringLiteral,
	isTypeReferenceNode,
	type Node,
	type SourceFile,
} from "typescript/ast";
import { nodesWhere } from "#rules/stories/syntax.ts";

// These modules export the global they are named after, such as Number.Number.
const WITH_GLOBAL: ReadonlySet<string> = new Set(["Array", "BigInt", "Boolean", "Number", "RegExp", "String"]);

const NAMED_LIKE_GLOBALS: ReadonlySet<string> = new Set([...WITH_GLOBAL, "Function", "Iterable", "Record", "Symbol"]);

export function globalNamedImports(tree: SourceFile): readonly ImportSpecifier[] {
	return tree.statements
		.filter(isImportDeclaration)
		.filter(({ moduleSpecifier }) => isStringLiteral(moduleSpecifier) && moduleSpecifier.text === "effect")
		.flatMap(({ importClause }) => {
			const bindings = importClause?.namedBindings;
			return bindings !== undefined && isNamedImports(bindings) ? [...bindings.elements] : [];
		})
		.filter(({ name, propertyName }) => NAMED_LIKE_GLOBALS.has((propertyName ?? name).text));
}

export function moduleName({ name, propertyName }: ImportSpecifier): string {
	return (propertyName ?? name).text;
}

export function isRenamed(specifier: ImportSpecifier): boolean {
	return moduleName(specifier) !== specifier.name.text;
}

interface Edit {
	readonly end: number;
	readonly start: number;
	readonly text: string;
}

function isReference(node: Node): boolean {
	const { parent } = node;
	if (isPropertyAccessExpression(parent) || isPropertyAssignment(parent)) {
		return parent.name !== node;
	}
	if (isQualifiedName(parent)) {
		return parent.left === node;
	}
	return !isImportSpecifier(parent);
}

// A type keeps its global meaning beside the import, and Array.isArray is the same function in both.
function staysGlobal({ parent }: Node, name: string): boolean {
	return (
		isTypeReferenceNode(parent)
		|| isExpressionWithTypeArguments(parent)
		|| (name === "Array" && isPropertyAccessExpression(parent) && parent.name.text === "isArray")
	);
}

function referencesTo(tree: SourceFile, name: string): readonly Node[] {
	return nodesWhere(tree, (node) => isIdentifier(node) && node.text === name && isReference(node));
}

function editsFor(tree: SourceFile, specifier: ImportSpecifier): readonly Edit[] {
	const name = moduleName(specifier);
	const hidden = WITH_GLOBAL.has(name) ? `${name}.${name}` : `globalThis.${name}`;
	function written(node: Node, local: string, text: string): Edit {
		return { end: node.end, start: node.getStart(tree), text: isShorthandPropertyAssignment(node.parent) ? `${local}: ${text}` : text };
	}
	return [
		{ end: specifier.name.end, start: (specifier.propertyName ?? specifier.name).getStart(tree), text: name },
		...referencesTo(tree, specifier.name.text).map((node) => written(node, specifier.name.text, name)),
		...referencesTo(tree, name)
			.filter((node) => !staysGlobal(node, name))
			.map((node) => written(node, name, hidden)),
	];
}

export function withEffectNames(tree: SourceFile): string {
	return globalNamedImports(tree)
		.filter(isRenamed)
		.flatMap((specifier) => editsFor(tree, specifier))
		.toSorted((left, right) => right.start - left.start)
		.reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), tree.text);
}
