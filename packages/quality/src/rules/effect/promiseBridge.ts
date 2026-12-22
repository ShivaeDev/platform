import {
	type CallExpression,
	type Declaration,
	type Expression,
	findAncestor,
	type Identifier,
	isArrowFunction,
	isCallExpression,
	isElementAccessExpression,
	isExpression,
	isIdentifier,
	isImportClause,
	isImportDeclaration,
	isImportSpecifier,
	isNamespaceImport,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isStringLiteral,
	isStringLiteralLikeNode,
	isTaggedTemplateExpression,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf, isFunctionLike } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { packageNameOf } from "#imports/packageName.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { serviceProperty } from "#ts7/serviceAssemblySyntax.ts";

function rootIdentifier(expression: Expression): Identifier | undefined {
	if (isIdentifier(expression)) {
		return expression;
	}
	return isPropertyAccessExpression(expression) || isElementAccessExpression(expression) || isCallExpression(expression)
		? rootIdentifier(expression.expression)
		: undefined;
}

function calleeOf(node: Node): Identifier | undefined {
	if (isTaggedTemplateExpression(node)) {
		return rootIdentifier(node.tag);
	}
	return isCallExpression(node) ? rootIdentifier(node.expression) : undefined;
}

function moduleOf(declaration: Declaration): string | undefined {
	if (!(isImportSpecifier(declaration) || isNamespaceImport(declaration) || isImportClause(declaration))) {
		return undefined;
	}
	const module = findAncestor(declaration, isImportDeclaration)?.moduleSpecifier;
	return module !== undefined && isStringLiteral(module) ? module.text : undefined;
}

function bridgeCall(checker: Checker, node: Node): boolean {
	return isCallExpression(node) && /^effect(?:\.Effect|\/Effect)\.(?:tryPromise|promise)$/u.test(boundaryReference(checker, node.expression) ?? "");
}

function callbackOf(node: CallExpression): Node | undefined {
	const [argument] = node.arguments;
	return argument !== undefined && isObjectLiteralExpression(argument) ? serviceProperty(argument, "try") : argument;
}

function ownSpecifier(specifier: string, workspace: ReadonlySet<string>): boolean {
	if (/^[.#/]/u.test(specifier)) {
		return true;
	}
	const name = packageNameOf(specifier);
	return name === "effect" || name.startsWith("@effect/") || name.startsWith("@shivaedev/") || workspace.has(name);
}

function ownImport(callback: Node, workspace: ReadonlySet<string>): boolean {
	const body = isArrowFunction(callback) && isExpression(callback.body) ? callback.body : undefined;
	const [specifier] = body !== undefined && isCallExpression(body) && body.expression.kind === SyntaxKind.ImportKeyword ? body.arguments : [];
	return specifier !== undefined && isStringLiteralLikeNode(specifier) && ownSpecifier(specifier.text, workspace);
}

function outsideLibrary(checker: Checker, workspace: ReadonlySet<string>) {
	return (identifier: Identifier): string | undefined => {
		const specifier = declarationsOf(symbolAt(checker, identifier)).flatMap((declaration) => moduleOf(declaration) ?? [])[0];
		return specifier === undefined || specifier.startsWith("node:") || ownSpecifier(specifier, workspace) ? undefined : specifier;
	};
}

export const UNNAMED_BRIDGE = "a Promise bridge";

// Every Effect.promise or Effect.tryPromise turns a Promise into an Effect, whatever produced it. Only a bridge whose callback calls an imported library is named and reported; the others are adapters/ evidence, because a client typed by the repository's own interface or a dynamic import is accepted in core code. A dynamic import of the repository's own module or Effect only defers its evaluation and is no bridge.
export function promiseBridge(checker: Checker, workspace: ReadonlySet<string>) {
	const library = outsideLibrary(checker, workspace);
	function bridged(callback: Node): string | undefined {
		const root = isExpression(callback) && !isFunctionLike(callback) ? rootIdentifier(callback) : undefined;
		const direct = root === undefined ? undefined : library(root);
		if (direct !== undefined) {
			return direct;
		}
		function visit(node: Node): string | undefined {
			const callee = calleeOf(node);
			return (callee === undefined ? undefined : library(callee)) ?? node.forEachChild(visit);
		}
		return callback.forEachChild(visit);
	}
	return (node: Node): string | undefined => {
		if (!(isCallExpression(node) && bridgeCall(checker, node))) {
			return undefined;
		}
		const callback = callbackOf(node);
		if (callback !== undefined && ownImport(callback, workspace)) {
			return undefined;
		}
		const found = callback === undefined ? undefined : bridged(callback);
		return found === undefined ? UNNAMED_BRIDGE : `Promise bridge to the library ${found}`;
	};
}

// A call inside a bridge callback whose callee is an imported library binding is the one the bridge finding already names.
export function bridgedLibraryCall(checker: Checker, workspace: ReadonlySet<string>) {
	const library = outsideLibrary(checker, workspace);
	return (node: CallExpression): boolean => {
		const callee = calleeOf(node);
		if (callee === undefined || library(callee) === undefined) {
			return false;
		}
		const bridge = findAncestor(node.parent, (ancestor) => bridgeCall(checker, ancestor));
		const callback = bridge !== undefined && isCallExpression(bridge) ? callbackOf(bridge) : undefined;
		return callback !== undefined && callback.pos <= node.pos && node.end <= callback.end;
	};
}
