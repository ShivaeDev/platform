import {
	type BindingElement,
	type CallExpression,
	isArrayBindingPattern,
	isArrayLiteralExpression,
	isAsExpression,
	isBindingElement,
	isCallExpression,
	isIdentifier,
	isImportSpecifier,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isSpreadAssignment,
	isVariableDeclaration,
	type Node,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { isFunctionLike, signatureDeclaration } from "#compiler/nodes.ts";
import { signatureAt, symbolAt } from "#compiler/symbols.ts";
import { type Trace, trace } from "#compiler/trace.ts";
import { iterationOrigin, type Origin } from "#rules/stories/collectionOrigins.ts";
import { importFrom } from "#rules/stories/importFrom.ts";
import { returnValues } from "#rules/stories/returnValues.ts";

type From = Trace<Exclude<Origin, undefined>>;

const IMPORTED: ReadonlyMap<string, Origin> = new Map([
	["@effect/vitest#describe", "suite"],
	["@shivaedev/test-kits/theme/adapters/story.ts#themeStory", "factory"],
	["@shivaedev/test-story/server/storyKit.ts#storyKit", "factory"],
	["vitest#describe", "suite"],
]);

function member(receiver: Origin, name: string): Origin {
	if (receiver === "kit") {
		return name === "it" ? "story" : undefined;
	}
	return receiver === "story" || receiver === "suite" ? receiver : undefined;
}

// `{ ...kit, places }` and `{ it: kit.it }`
function carriesKit(property: Node, from: From): boolean {
	return isSpreadAssignment(property)
		? from.node(property.expression) === "kit"
		: isPropertyAssignment(property) && from.node(property.initializer) === "story";
}

function literal(node: Node, from: From): Origin {
	if (isObjectLiteralExpression(node)) {
		return node.properties.some((property) => carriesKit(property, from)) ? "kit" : undefined;
	}
	return isArrayLiteralExpression(node) ? node.elements.map((element) => from.node(element)) : undefined;
}

function binding(node: BindingElement, from: From): Origin {
	const value = from.node(node.parent.parent);
	if (isArrayBindingPattern(node.parent)) {
		return typeof value === "object" ? value[node.parent.elements.indexOf(node)] : undefined;
	}
	return member(value, (node.propertyName ?? node.name)?.getText() ?? "");
}

function called(node: CallExpression, from: From, checker: Checker): Origin {
	const callee = from.node(node.expression);
	if (callee === "function") {
		const values = returnValues(signatureDeclaration(signatureAt(checker, node)));
		return values.some((value) => value !== undefined && from.node(value) === "kit") ? "kit" : undefined;
	}
	return callee === "factory" ? "kit" : callee;
}

function declared(node: Node, from: From): Origin {
	if (isImportSpecifier(node)) {
		return IMPORTED.get(`${importFrom(node)}#${node.name.text}`);
	}
	if (isVariableDeclaration(node)) {
		return node.initializer === undefined ? iterationOrigin(node, from.node) : from.node(node.initializer);
	}
	return isBindingElement(node) ? binding(node, from) : undefined;
}

export function storyOrigins(checker: Checker): (node: Node) => Origin {
	return trace<Exclude<Origin, undefined>>(checker, (node, from) => {
		if (isFunctionLike(node)) {
			return "function";
		}
		if (isIdentifier(node)) {
			return from.symbol(symbolAt(checker, node));
		}
		if (isPropertyAccessExpression(node)) {
			return member(from.node(node.expression), node.name.text);
		}
		if (isCallExpression(node)) {
			return called(node, from, checker);
		}
		if (isAsExpression(node)) {
			return from.node(node.expression);
		}
		return literal(node, from) ?? declared(node, from);
	}).node;
}
