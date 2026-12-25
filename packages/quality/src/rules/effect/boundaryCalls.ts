import {
	type CallExpression,
	type ConciseBody,
	type Expression,
	findAncestor,
	isArrowFunction,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isPrivateIdentifier,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isThrowStatement,
	isVariableDeclaration,
	type Node,
	SyntaxKind,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { declarationsAt, isFunctionLike } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";
import { inAdaptersOrTestSupport } from "#naming/unsafeFolders.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { runnerReference } from "#rules/effect/runnerReference.ts";

function synchronousIo(reference: string): boolean {
	return /^(?:node:)?fs\.[^.]+Sync$/u.test(reference) || /^(?:node:)?child_process\.(?:execSync|execFileSync|spawnSync)$/u.test(reference);
}

function knownThrowing(reference: string): boolean {
	return (
		(synchronousIo(reference) && !/^(?:node:)?fs\.existsSync$/u.test(reference))
		|| /^(?:JSON\.parse|decodeURI|decodeURIComponent|encodeURI|encodeURIComponent|BigInt)$/u.test(reference)
		|| /^(?:effect\.Schema|effect\/Schema)\.(?:decodeUnknownSync|decodeSync|encodeUnknownSync|encodeSync)$/u.test(reference)
	);
}

function immediateBody(node: Node): ConciseBody | undefined {
	if (!(isFunctionDeclaration(node) || isMethodDeclaration(node) || isArrowFunction(node) || isFunctionExpression(node))) {
		return undefined;
	}
	if (
		node.modifiers?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword)
		|| ("asteriskToken" in node && node.asteriskToken !== undefined)
	) {
		return undefined;
	}
	return node.body;
}

const OUTSIDE = /\/node_modules\/|\.d\.[cm]?ts$/u;

function functionBody(checker: Checker, expression: Expression, follows: boolean): ConciseBody | undefined {
	if (isArrowFunction(expression) || isFunctionExpression(expression)) {
		return immediateBody(expression);
	}
	const name = isPropertyAccessExpression(expression) ? expression.name : expression;
	const symbol = isIdentifier(name) || isPrivateIdentifier(name) ? symbolAt(checker, name) : undefined;
	const target = symbol !== undefined && follows ? targetOf(checker, symbol) : symbol;
	const own = expression.getSourceFile().path;
	for (const declaration of declarationsAt(target, (path) => (follows ? !OUTSIDE.test(path) : path === own))) {
		if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
			return functionBody(checker, declaration.initializer, follows);
		}
		const body = immediateBody(declaration);
		if (body !== undefined) {
			return body;
		}
	}
	return undefined;
}

// `Effect.try(() => parse(text))` or `Effect.try({ catch, try: () => parse(text) })`, which turns the throw into a typed failure
function triedByEffect(checker: Checker, node: Node): boolean {
	const callback = findAncestor(node, isFunctionLike);
	const member = callback !== undefined && isPropertyAssignment(callback.parent) ? callback.parent : callback;
	if (member === undefined) {
		return false;
	}
	const named = (isPropertyAssignment(member) || isMethodDeclaration(member)) && isObjectLiteralExpression(member.parent);
	const call = named ? member.parent.parent : member.parent;
	return (
		isCallExpression(call)
		&& (!named || member.name.getText() === "try")
		&& /^effect(?:\.Effect|\/Effect)\.try$/u.test(boundaryReference(checker, call.expression) ?? "")
	);
}

export function boundaryCalls(checker: Checker) {
	const known = new Map<Node, boolean>();
	function throws(body: Node): boolean {
		const previous = known.get(body);
		if (previous !== undefined) {
			return previous;
		}
		function visit(node: Node): boolean {
			return isThrowStatement(node) || (!isFunctionLike(node) && (node.forEachChild(visit) ?? false));
		}
		const result = visit(body);
		known.set(body, result);
		return result;
	}
	function guard(call: CallExpression, follows: boolean): boolean {
		const body = functionBody(checker, call.expression, follows);
		return body !== undefined && !inAdaptersOrTestSupport(body.getSourceFile().fileName) && throws(body);
	}
	function unsafeSync(call: CallExpression, follows: boolean): boolean {
		const callback = call.arguments[0];
		const body = callback === undefined ? undefined : functionBody(checker, callback, follows);
		if (body === undefined) {
			return callback !== undefined && knownThrowing(boundaryReference(checker, callback) ?? "");
		}
		function visit(node: Node): boolean {
			if (isFunctionLike(node)) {
				return false;
			}
			if (isThrowStatement(node)) {
				return true;
			}
			if (isCallExpression(node) && (knownThrowing(boundaryReference(checker, node.expression) ?? "") || guard(node, follows))) {
				return true;
			}
			return node.forEachChild(visit) ?? false;
		}
		return visit(body);
	}
	function runner(node: Node, entryPoint: boolean): string | undefined {
		const reference = entryPoint ? undefined : runnerReference(checker, node);
		return reference === undefined ? undefined : `${reference} outside an entry point`;
	}
	function throwing(node: Node, follows: boolean): string | undefined {
		if (!isCallExpression(node)) {
			return undefined;
		}
		if (/^effect(?:\.Effect|\/Effect)\.sync$/u.test(boundaryReference(checker, node.expression) ?? "") && unsafeSync(node, follows)) {
			return "Effect.sync with a throwing body";
		}
		return guard(node, follows) && !triedByEffect(checker, node) ? `throwing helper call (${node.expression.getText()})` : undefined;
	}
	function io(node: Node): string | undefined {
		const reference = isCallExpression(node) ? (boundaryReference(checker, node.expression) ?? "") : "";
		return synchronousIo(reference) ? `synchronous IO (${reference})` : undefined;
	}
	return {
		imported: (node: Node) => throwing(node, true),
		local: (node: Node, entryPoint: boolean) => runner(node, entryPoint) ?? io(node) ?? throwing(node, false),
	};
}
