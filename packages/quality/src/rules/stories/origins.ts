import {
	type BindingElement,
	type CallExpression,
	type Expression,
	type Identifier,
	isArrayBindingPattern,
	isArrayLiteralExpression,
	isAsExpression,
	isBindingElement,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isImportSpecifier,
	isNamespaceImport,
	isObjectLiteralExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isStringLiteral,
	isTaggedTemplateExpression,
	isVariableDeclaration,
	type Node,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { isFunctionLike, signatureDeclaration } from "#compiler/nodes.ts";
import { signatureAt, symbolAt, targetAt, valueAt } from "#compiler/symbols.ts";
import { type Trace, trace } from "#compiler/trace.ts";
import { iterationOrigin, type Origin } from "#rules/stories/collectionOrigins.ts";
import { importFrom, importOrigin } from "#rules/stories/importOrigin.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";
import { memberName } from "#ts7/rules/stories/syntax.ts";

type From = Trace<Exclude<Origin, undefined>>;

function binding(node: BindingElement, from: From): Origin {
	if (!isVariableDeclaration(node.parent.parent)) {
		return undefined;
	}
	const value = from.node(node.parent.parent);
	if (isArrayBindingPattern(node.parent)) {
		return typeof value === "object" ? value[node.parent.elements.indexOf(node)] : undefined;
	}
	const name = node.propertyName ?? node.name;
	return name !== undefined && (isIdentifier(name) || isStringLiteral(name)) ? member(value, name.text) : undefined;
}

function declaration(node: Node, from: From, checker: Checker): Origin {
	if (isImportSpecifier(node)) {
		return importOrigin(importFrom(node), (node.propertyName ?? node.name).text);
	}
	if (isNamespaceImport(node)) {
		return importOrigin(importFrom(node));
	}
	if (isVariableDeclaration(node) || isPropertyAssignment(node)) {
		return node.initializer === undefined ? iterationOrigin(node, from.node) : from.node(node.initializer);
	}
	if (isShorthandPropertyAssignment(node)) {
		return from.symbol(valueAt(checker, node.name));
	}
	return isBindingElement(node) ? binding(node, from) : undefined;
}

function object(node: ObjectLiteralExpression, from: From): Origin {
	for (const property of [...node.properties].reverse()) {
		if ("name" in property && property.name?.getText() === "it") {
			return from.node(property) === "story" ? "kit" : undefined;
		}
		if (isSpreadAssignment(property) && from.node(property.expression) === "kit") {
			return "kit";
		}
	}
	return undefined;
}

function member(receiver: Origin, name: string): Origin {
	if ((receiver === "effectKit" && name === "effectApp") || (receiver === "kit" && name === "it")) {
		return receiver === "kit" ? "story" : "plain";
	}
	if (receiver === "story" || receiver === "plain" || receiver === "suite") {
		return receiver;
	}
	const from = receiver === "vitest" ? "vitest" : undefined;
	return importOrigin(receiver === "stories" ? "@shivaedev/test-story/server/storyKit.ts" : from, name);
}

function identifier(node: Identifier, from: From, checker: Checker): Origin {
	const value = symbolAt(checker, node);
	const known = from.symbol(value);
	if (known !== undefined || node.text === "describe" || node.text === "suite") {
		return known ?? "suite";
	}
	return value === undefined && (node.text === "it" || node.text === "test") ? "plain" : undefined;
}

function call(node: CallExpression, from: From, checker: Checker): Origin {
	const callee = from.node(node.expression);
	if (callee === "function") {
		const values = returnValues(signatureDeclaration(signatureAt(checker, node)));
		return values.length > 0 && values.every((value) => value !== undefined && from.node(value) === "kit") ? "kit" : callee;
	}
	if (callee === "factory" || callee === "effectFactory") {
		return callee === "factory" ? "kit" : "effectKit";
	}
	return callee;
}

// A member of a name that the sources do not declare, such as one from an outside library, leads nowhere.
export function declaresRoot(checker: Checker, chain: Expression): boolean {
	const root = rootName(chain);
	return root !== undefined && (targetAt(checker, root)?.declarations.length ?? 0) > 0;
}

function expression(node: Node, from: From, checker: Checker): Origin {
	if (isParenthesizedExpression(node) || isAsExpression(node) || isSatisfiesExpression(node)) {
		return from.node(node.expression);
	}
	if (isCallExpression(node)) {
		return call(node, from, checker);
	}
	if (isTaggedTemplateExpression(node)) {
		return from.node(node.tag);
	}
	if (isPropertyAccessExpression(node)) {
		return (
			member(from.node(node.expression), node.name.text) ?? (declaresRoot(checker, node) ? from.symbol(symbolAt(checker, node.name)) : undefined)
		);
	}
	if (isElementAccessExpression(node)) {
		return member(from.node(node.expression), memberName(node) ?? "");
	}
	return isIdentifier(node) ? identifier(node, from, checker) : declaration(node, from, checker);
}

export function storyOrigins(checker: Checker): (node: Node) => Origin {
	return trace<Exclude<Origin, undefined>>(checker, (node, from) => {
		if (isFunctionLike(node)) {
			return "function";
		}
		if (isObjectLiteralExpression(node)) {
			return object(node, from);
		}
		return isArrayLiteralExpression(node) ? node.elements.map(from.node) : expression(node, from, checker);
	}).node;
}
