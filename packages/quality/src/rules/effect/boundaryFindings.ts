import {
	canHaveModifiers,
	isArrowFunction,
	isAwaitExpression,
	isCallExpression,
	isElementAccessExpression,
	isForOfStatement,
	isIdentifier,
	isMethodDeclaration,
	isNewExpression,
	isPropertyAccessExpression,
	isStringLiteral,
	isThrowStatement,
	isTryStatement,
	isVariableDeclarationList,
	type Node,
	NodeFlags,
	SyntaxKind,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import type { Finding } from "#rule.ts";
import { boundaryCalls } from "#rules/effect/boundaryCalls.ts";
import { boundaryEntryPoint } from "#rules/effect/entryModule.ts";
import { promiseBridge, UNNAMED_BRIDGE } from "#rules/effect/promiseBridge.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

function asyncConstruct(node: Node): string | undefined {
	if (!(isFunctionLike(node) && canHaveModifiers(node) && node.getModifiers()?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword))) {
		return undefined;
	}
	if (isArrowFunction(node)) {
		return "async arrow";
	}
	return isMethodDeclaration(node) ? "async method" : "async function";
}

function thenCall(node: Node): boolean {
	if (!isCallExpression(node)) {
		return false;
	}
	const callee = node.expression;
	return (
		(isPropertyAccessExpression(callee) && callee.name.text === "then")
		|| (isElementAccessExpression(callee) && isStringLiteral(callee.argumentExpression) && callee.argumentExpression.text === "then")
	);
}

function construct(node: Node): string | undefined {
	if (isVariableDeclarationList(node) && (node.flags & NodeFlags.AwaitUsing) === NodeFlags.AwaitUsing) {
		return "await";
	}
	if (isAwaitExpression(node) || (isForOfStatement(node) && node.awaitModifier !== undefined)) {
		return "await";
	}
	if (isNewExpression(node) && isIdentifier(node.expression) && node.expression.text === "Promise") {
		return "new Promise(...)";
	}
	if (thenCall(node)) {
		return ".then(...)";
	}
	if (isTryStatement(node)) {
		return TRY;
	}
	return isThrowStatement(node) ? "throw statement" : asyncConstruct(node);
}

const TRY = "try statement";

export function boundaryGuidance(name: string): string {
	if (name === TRY) {
		return `Uses ${name}. A failed Effect does not throw, so catch never sees it: handle its failure by name with Effect.catchTag, and clean up with Effect.ensuring. Wrap a call that throws in Effect.try with a tagged error. When a library forces a try, move that code into a module under adapters/ that returns an Effect.`;
	}
	return `Uses ${name}. Model the work with Effect; fail with a tagged error (or Effect.die for a defect). When a library forces it, move that code into a module under adapters/ that returns an Effect.`;
}

// A module read on its own names what it imports but cannot see into it, so a helper from another module counts only where the caller asks with its imports resolved.
export function boundaryNames(checker: Checker, workspace: ReadonlySet<string>) {
	const { imported, local } = boundaryCalls(checker);
	const bridge = promiseBridge(checker, workspace);
	return { imported, local: (node: Node, entryPoint: boolean) => construct(node) ?? local(node, entryPoint) ?? bridge(node) };
}

export function boundaryFindings(files: readonly ProgramFile[], checker: Checker, workspace: ReadonlySet<string>): readonly Finding[] {
	const { local } = boundaryNames(checker, workspace);
	return files.flatMap((file) => {
		const entryPoint = boundaryEntryPoint(file, checker);
		return nodesWhere(file.tree, () => true).flatMap((node) => {
			const name = local(node, entryPoint);
			return name === undefined
				? []
				: [{ ...findingAt(file, node, boundaryGuidance(name)), ...(name === UNNAMED_BRIDGE ? { evidenceOnly: true as const } : {}) }];
		});
	});
}
