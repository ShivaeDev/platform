import {
	type Expression,
	isArrowFunction,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isFunctionTypeNode,
	isIdentifier,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isParameterDeclaration,
	isPropertyAssignment,
	isReturnStatement,
	isVariableDeclaration,
	type Node,
	type ParameterDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker, Signature } from "@typescript/native/sync";
import { declarationsOf, signatureDeclaration } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { callbackEscapes } from "#ts7/callbackEscapes.ts";
import { contextualCallbackType } from "#ts7/foreignCallback.ts";
import { frameworkOwner } from "#ts7/frameworkOwner.ts";
import { effectApi, resolvedValue } from "#ts7/serviceModelSyntax.ts";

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

export function frameworkCallback(checker: Checker, node: Node, local: ReadonlySet<SourceFile>, seen = new Set<Node>()): boolean {
	if (seen.has(node)) {
		return false;
	}
	seen.add(node);
	if (isMethodDeclaration(node) && suppliedCallback(checker, node, local)) {
		return true;
	}
	if (!(isArrowFunction(node) || isFunctionExpression(node))) {
		return false;
	}
	if (isCallExpression(node.parent)) {
		if (wrapsEffectFunction(checker, node.parent.expression)) {
			return false;
		}
		if (frameworkOwner(checker, node.parent.expression, local, (owner) => frameworkCallback(checker, owner, local, seen))) {
			const parent = node.parent.parent;
			return !(
				(isVariableDeclaration(parent)
					|| isReturnStatement(parent)
					|| isPropertyAssignment(parent)
					|| (isCallExpression(parent) && parent.expression === node.parent))
				&& callbackEscapes(checker, node.parent, node)
			);
		}
		return !callbackEscapes(checker, node.parent, node);
	}
	if (suppliedCallback(checker, node, local)) {
		return true;
	}
	const property = node.parent;
	const object = property.parent;
	const call = object.parent;
	return (
		isPropertyAssignment(property)
		&& isObjectLiteralExpression(object)
		&& isCallExpression(call)
		&& checker
			.getTypeAtLocation(call.expression)
			.getCallSignatures()
			.some((signature) => supplied(signature, local))
	);
}

function overloadedParameter(checker: Checker, parameter: ParameterDeclaration): ParameterDeclaration | undefined {
	const fn = parameter.parent;
	if ((isFunctionDeclaration(fn) || isMethodDeclaration(fn)) && fn.name !== undefined) {
		const symbol = symbolAt(checker, fn.name);
		const signature = declarationsOf(symbol).find(
			(declaration) => (isFunctionDeclaration(declaration) || isMethodDeclaration(declaration)) && declaration.body === undefined,
		);
		if (signature !== undefined && (isFunctionDeclaration(signature) || isMethodDeclaration(signature))) {
			return signature.parameters[fn.parameters.indexOf(parameter)];
		}
	}
	return undefined;
}

export function parameterSite(checker: Checker, parameter: ParameterDeclaration, local: ReadonlySet<SourceFile>): ParameterDeclaration {
	const fn = parameter.parent;
	const overload = overloadedParameter(checker, parameter);
	if (overload !== undefined) {
		return overload;
	}
	if (!(isArrowFunction(fn) || isFunctionExpression(fn))) {
		return parameter;
	}
	const contextual = checker.getContextualType(fn);
	const signature = contextual === undefined ? undefined : checker.getNonNullableType(contextual).getCallSignatures()[0];
	const declared = signatureDeclaration(signature);
	if (declared !== undefined && declared !== fn && local.has(declared.getSourceFile())) {
		const site = declared.parameters[fn.parameters.indexOf(parameter)];
		if (site !== undefined && isParameterDeclaration(site)) {
			return site;
		}
	}
	const variable = fn.parent;
	if (!(isVariableDeclaration(variable) && variable.type !== undefined && isFunctionTypeNode(variable.type))) {
		return parameter;
	}
	return variable.type.parameters[fn.parameters.indexOf(parameter)] ?? parameter;
}
