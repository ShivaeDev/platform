import {
	type CallExpression,
	isCallExpression,
	isExpression,
	isIdentifier,
	isNewExpression,
	isObjectLiteralExpression,
	isParameterDeclaration,
	isYieldExpression,
	type NewExpression,
	type Node,
	type ParameterDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf, isFunctionLike } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { propertyOf, signatureAt, symbolAt } from "#compiler/symbols.ts";
import { foreignCallbackParameter, foreignDeclaration, suppliedSignature } from "#ts7/foreignCallback.ts";
import { parameterOrigins } from "#ts7/parameterOrigins.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";
import { serviceProperty } from "#ts7/serviceAssemblySyntax.ts";
import { effectApi, resolvedValue } from "#ts7/serviceModelSyntax.ts";

function constructed(checker: Checker, node: Node, seen = new Set<Node>()): boolean {
	if (seen.has(node)) {
		return false;
	}
	seen.add(node);
	if (isExpression(node)) {
		const value = resolvedValue(checker, node);
		if (value !== node) {
			return constructed(checker, value, seen);
		}
	}
	if (isCallExpression(node) || isNewExpression(node)) {
		return acquisition(checker, node, seen);
	}
	if (isYieldExpression(node)) {
		return node.expression === undefined ? false : constructed(checker, node.expression, seen);
	}
	return isFunctionLike(node) && returnValues(node).some((value) => value !== undefined && constructed(checker, value, seen));
}

function acquisition(checker: Checker, node: CallExpression | NewExpression, seen: Set<Node>): boolean {
	const signature = signatureAt(checker, node);
	if (suppliedSignature(signature)) {
		return true;
	}
	if (isCallExpression(node)) {
		const factory = resolvedValue(checker, node.expression);
		if (isFunctionLike(factory) && constructed(checker, factory, seen)) {
			return true;
		}
	}
	if (!(isCallExpression(node) && ["promise", "tryPromise", "sync", "acquireRelease"].some((name) => effectApi(checker, node.expression, name)))) {
		return false;
	}
	const value = node.arguments[0];
	const callback = value !== undefined && isObjectLiteralExpression(value) ? serviceProperty(value, "try") : value;
	return callback !== undefined && constructed(checker, callback, seen);
}

export function foreignResources(compiled: PackageProgram, sources: readonly SourceFile[]) {
	const { checker } = compiled;
	const originates = parameterOrigins(compiled, sources);
	return (parameter: ParameterDeclaration): boolean => {
		const type = checker.getTypeAtLocation(parameter);
		if (!declarationsOf(type.getSymbol()).some(foreignDeclaration) || propertyOf(type, "~effect/Context/Service") !== undefined) {
			return false;
		}
		return originates(parameter, (value) => {
			const declaration = isIdentifier(value) ? symbolAt(checker, value)?.valueDeclaration?.resolve() : value;
			return (
				(declaration !== undefined && isParameterDeclaration(declaration) && foreignCallbackParameter(checker, declaration))
				|| constructed(checker, value)
			);
		});
	};
}
