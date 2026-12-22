import {
	type CallExpression,
	type Expression,
	type Identifier,
	isCallExpression,
	isExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isTypeNode,
	isYieldExpression,
	type Node,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import { type Checker, SymbolFlags, TypeFlags } from "@typescript/native/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { symbolAt, targetOf, typeAt } from "#compiler/symbols.ts";
import { containerDependency } from "#containerDependency.ts";
import type { Finding } from "#rule.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { serviceTypes } from "#rules/effect/serviceTypes.ts";
import { returnValues } from "#rules/stories/returnValues.ts";
import { serviceProperty } from "#serviceAssemblySyntax.ts";
import { effectApi, effectSuccess, resolvedValue } from "#serviceModelSyntax.ts";

export interface ServiceDefinition {
	readonly config: ObjectLiteralExpression;
	readonly file: ProgramFile;
}

function capturesDependency(
	checker: Checker,
	value: Node,
	services: ReturnType<typeof serviceTypes>,
	seen = new Set<Node>(),
	closing = false,
): boolean {
	if (seen.has(value) || isTypeNode(value)) {
		return false;
	}
	seen.add(value);
	if (isYieldExpression(value) && value.expression !== undefined && services.carries(typeAt(checker, value.expression))) {
		return !["effect.Scope.Scope", "effect/Scope.Scope"].includes(boundaryReference(checker, value.expression) ?? "");
	}
	if (!closing && isExpression(value) && typeAt(checker, value).flags & (TypeFlags.StringLike | TypeFlags.NumberLike | TypeFlags.BooleanLike)) {
		return false;
	}
	if (isCallExpression(value)) {
		return callDependency(checker, value, services, seen, closing);
	}
	if (isIdentifier(value)) {
		return identifierDependency(checker, value, services, seen, closing);
	}
	return value.forEachChild((child) => capturesDependency(checker, child, services, seen, closing || isFunctionLike(value)) || undefined) ?? false;
}

function identifierDependency(
	checker: Checker,
	value: Identifier,
	services: ReturnType<typeof serviceTypes>,
	seen: Set<Node>,
	closing: boolean,
): boolean {
	const symbol = symbolAt(checker, value);
	if (symbol !== undefined && targetOf(checker, symbol).flags & SymbolFlags.ValueModule) {
		return false;
	}
	const resolved = resolvedValue(checker, value);
	return resolved === value ? services.carries(typeAt(checker, value)) : capturesDependency(checker, resolved, services, seen, closing);
}

// A service whose shape is inferred is known by the yield that read it.
function injected(checker: Checker, owner: Expression, services: ReturnType<typeof serviceTypes>): boolean {
	return services.implementation(typeAt(checker, owner)) || isYieldExpression(resolvedValue(checker, owner));
}

function callDependency(
	checker: Checker,
	value: CallExpression,
	services: ReturnType<typeof serviceTypes>,
	seen: Set<Node>,
	closing: boolean,
): boolean {
	const owner = isPropertyAccessExpression(value.expression) ? value.expression.expression : undefined;
	return (
		(owner !== undefined && injected(checker, owner, services) && capturesDependency(checker, owner, services, seen, closing))
		|| value.arguments.some((argument) => capturesDependency(checker, argument, services, seen, closing))
	);
}

function retainsDependency(checker: Checker, initialize: Expression, services: ReturnType<typeof serviceTypes>): boolean {
	const type = typeAt(checker, initialize);
	const state = effectSuccess(checker, type);
	if (services.carries(type) || (state !== undefined && (services.carries(state) || containerDependency(checker, state, services)))) {
		return true;
	}
	// A function in state can hide a service even when its public type does not carry it.
	function hides(node: Node): boolean {
		if (isFunctionLike(node)) {
			return returnValues(node).some((value) => value !== undefined && capturesDependency(checker, value, services));
		}
		const retained =
			isCallExpression(node) && ["succeed", "as"].some((name) => effectApi(checker, node.expression, name)) ? node.arguments.at(-1) : undefined;
		return (retained !== undefined && capturesDependency(checker, retained, services)) || (node.forEachChild(hides) ?? false);
	}
	return hides(resolvedValue(checker, initialize));
}

export function serviceStateFindings(compiled: PackageProgram, definitions: readonly ServiceDefinition[]): readonly Finding[] {
	const stateful = definitions.flatMap(({ config, file }) => {
		const initialize = serviceProperty(config, "initialize");
		return initialize === undefined ? [] : [{ file, initialize }];
	});
	const services = serviceTypes(compiled);
	return stateful.flatMap(({ file, initialize }) =>
		retainsDependency(compiled.checker, initialize, services)
			? [
					findingAt(
						file,
						initialize,
						"Initializer state carries a dependency. Declare it in requires and yield it in each operation. Keep only owned caches, refs, locks and captured context data in initialize; choose their lifetime where the Layer is registered.",
					),
				]
			: [],
	);
}
