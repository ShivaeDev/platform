import {
	isBindingElement,
	isFunctionDeclaration,
	isIdentifier,
	isJsxAttribute,
	isParameterDeclaration,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isVariableDeclaration,
	type Node,
	type SourceFile,
} from "typescript/ast";
import { LEAST_WORDS, type WrittenFunction } from "#rules/copies/longFunctions.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const COMMENT_LINES = /^\s*\/\/.*$/gmu;
const LAYOUT = /\s+|,(?=\s*[)\]}])/gu;
const NAMES_AND_LAYOUT = /[\w$\s,]+/gu;

export function functionOutline({ body }: WrittenFunction, tree: SourceFile): string | undefined {
	return body === undefined ? undefined : tree.text.slice(body.pos, body.end).replaceAll(COMMENT_LINES, "").replaceAll(NAMES_AND_LAYOUT, "");
}

// In `{ total }` the name is a property as well, so another name there reads something else.
function ownNames(node: Node): readonly string[] {
	if (isParameterDeclaration(node) || isVariableDeclaration(node) || (isBindingElement(node) && node.propertyName !== undefined)) {
		return node.name !== undefined && isIdentifier(node.name) ? [node.name.text] : [];
	}
	return isFunctionDeclaration(node) && node.name !== undefined ? [node.name.text] : [];
}

export function namesProperty(node: Node): boolean {
	const { parent } = node;
	return (
		isShorthandPropertyAssignment(parent)
		|| ((isPropertyAccessExpression(parent) || isPropertyAssignment(parent) || isJsxAttribute(parent)) && parent.name === node)
		|| (isBindingElement(parent) && parent.propertyName === node)
	);
}

function isWord(node: Node): boolean {
	return node.forEachChild(() => true) !== true;
}

// What a function does, whatever it calls its own names, or undefined when it is too short to count.
export function functionText({ asteriskToken, body, modifiers, parameters }: WrittenFunction, tree: SourceFile): string | undefined {
	const parts = [...parameters.flatMap(({ initializer, name }) => [name, initializer]), body].filter((part) => part !== undefined);
	if (parts.flatMap((part) => nodesWhere(part, isWord)).length < LEAST_WORDS) {
		return undefined;
	}
	const declared = [...parameters, ...parts].flatMap((part) => nodesWhere(part, (node) => ownNames(node).length > 0));
	const own = [...new Set(declared.flatMap(ownNames))];
	function textOf(part: Node): string {
		let text = "";
		let from = part.getStart(tree);
		for (const name of nodesWhere(part, isIdentifier).filter((node) => own.includes(node.text) && !namesProperty(node))) {
			text += `${tree.text.slice(from, name.getStart(tree))}$${own.indexOf(name.text)}`;
			from = name.end;
		}
		return text + tree.text.slice(from, part.end);
	}
	const isAsync = modifiers?.some((modifier) => modifier.getText(tree) === "async") === true;
	return [isAsync ? "async" : "", asteriskToken === undefined ? "" : "*", ...parts.map(textOf)]
		.join("\n")
		.replaceAll(COMMENT_LINES, "")
		.replaceAll(LAYOUT, "");
}
