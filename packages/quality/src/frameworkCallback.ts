import {
	type Expression,
	isArrowFunction,
	isCallExpression,
	isFunctionExpression,
	isIdentifier,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker, Signature } from "@typescript/native/sync";
import { signatureDeclaration } from "#compiler/nodes.ts";
import { contextualCallbackType } from "#contextualCallbackType.ts";
import { effectApi, resolvedValue } from "#serviceModelSyntax.ts";

function supplied(signature: Signature, local: ReadonlySet<SourceFile>): boolean {
	const declaration = signatureDeclaration(signature);
	return declaration !== undefined && !local.has(declaration.getSourceFile());
}

export function wrapsEffectFunction(checker: Checker, expression: Expression): boolean {
	let callee = expression;
	let value: Node = isIdentifier(callee) ? resolvedValue(checker, callee) : callee;
	while (isCallExpression(value)) {
		if (value.arguments.some((argument) => checker.getTypeAtLocation(argument).getCallSignatures().length > 0)) {
			return false;
		}
		callee = value.expression;
		value = isIdentifier(callee) ? resolvedValue(checker, callee) : callee;
	}
	return effectApi(checker, callee, "fn") || effectApi(checker, callee, "fnUntraced");
}

function suppliedCallback(checker: Checker, node: Node, local: ReadonlySet<SourceFile>): boolean {
	const contextual = contextualCallbackType(checker, node);
	return (contextual === undefined ? [] : checker.getNonNullableType(contextual).getCallSignatures()).some((signature) => supplied(signature, local));
}

// A callback's caller chooses its arguments: the function it is handed to, or the outside signature it implements.
export function frameworkCallback(checker: Checker, node: Node, local: ReadonlySet<SourceFile>): boolean {
	if ((isArrowFunction(node) || isFunctionExpression(node)) && isCallExpression(node.parent)) {
		return !wrapsEffectFunction(checker, node.parent.expression);
	}
	return suppliedCallback(checker, node, local);
}
