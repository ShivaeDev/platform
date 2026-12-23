import {
	isBindingElement,
	isCallExpression,
	isClassDeclaration,
	isEnumDeclaration,
	isFunctionDeclaration,
	isIdentifier,
	isInterfaceDeclaration,
	isParameterDeclaration,
	isShorthandPropertyAssignment,
	isTypeAliasDeclaration,
	isVariableDeclaration,
	type Node,
	type SourceFile,
} from "typescript/ast";
import { namesProperty } from "#rules/copies/functionText.ts";
import type { WrittenFunction } from "#rules/copies/longFunctions.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

function declaredName(node: Node): readonly string[] {
	const declares =
		isBindingElement(node)
		|| isClassDeclaration(node)
		|| isEnumDeclaration(node)
		|| isFunctionDeclaration(node)
		|| isInterfaceDeclaration(node)
		|| isParameterDeclaration(node)
		|| isTypeAliasDeclaration(node)
		|| isVariableDeclaration(node);
	return declares && node.name !== undefined && isIdentifier(node.name) ? [node.name.text] : [];
}

function declaredNames(source: Node): readonly string[] {
	return nodesWhere(source, (node) => declaredName(node).length > 0).flatMap(declaredName);
}

// A callback gets its values from the call it is passed to, so the name that call starts from counts as well.
function usedNames(written: WrittenFunction): readonly string[] {
	const { body, parameters, parent } = written;
	const root = isCallExpression(parent) ? rootName(parent.expression) : undefined;
	const own = new Set(declaredNames(written));
	const used = [...parameters.map(({ initializer }) => initializer), body]
		.filter((part) => part !== undefined)
		.flatMap((part) => nodesWhere(part, isIdentifier))
		.filter((node) => isShorthandPropertyAssignment(node.parent) || !namesProperty(node))
		.map(({ text }) => text)
		.filter((name) => !own.has(name));
	return root === undefined ? used : [root.text, ...used];
}

// What the names from outside a function stand for: an import is the same thing in every file, and a declaration belongs to its own file.
export function outsideNames(written: WrittenFunction, file: string, tree: SourceFile): string {
	const imports = importBindings(tree);
	const declared = new Set(declaredNames(tree));
	return usedNames(written)
		.map((name) => {
			const { imported, module } = imports.get(name) ?? { imported: name, module: declared.has(name) ? file : "" };
			return `${module}#${imported}`;
		})
		.join("\n");
}
