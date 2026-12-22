import {
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isShorthandPropertyAssignment,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { runMainReference } from "#rules/effect/entryModule.ts";

const RUNNER =
	/^effect[./](?:Effect\.run|ManagedRuntime\.make$|Runtime\.makeRunMain$|(?:FiberSet|FiberMap|FiberHandle)\.(?:makeRuntime|makeRuntimePromise|runtime|runtimePromise)$)/u;

function runnerExpression(node: Node): Node | undefined {
	if (isCallExpression(node)) {
		return isIdentifier(node.expression) ? node.expression : undefined;
	}
	if (!isIdentifier(node)) {
		return isPropertyAccessExpression(node) || isElementAccessExpression(node) ? node : undefined;
	}
	const parent = node.parent;
	if (isCallExpression(parent) && parent.expression === node) {
		return undefined;
	}
	return "name" in parent && parent.name === node && !isShorthandPropertyAssignment(parent) ? undefined : node;
}

export function runnerReference(checker: Checker, node: Node): string | undefined {
	const expression = runnerExpression(node);
	const reference = expression === undefined ? undefined : boundaryReference(checker, expression);
	return RUNNER.test(reference ?? "") || runMainReference(reference) ? reference : undefined;
}
