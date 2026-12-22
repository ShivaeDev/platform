import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isPropertyAccessExpression,
	isYieldExpression,
	type Node,
} from "@typescript/native/ast";
import { type Checker, TypeFlags } from "@typescript/native/sync";
import { typeAt, typeOf } from "#compiler/symbols.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { effectApi, resolvedValue } from "#serviceModelSyntax.ts";

const COMPOSERS = new Set(["effect.Context.merge", "effect/Context.merge", "effect.Scope.provide", "effect/Scope.provide"]);

function compositionInputs(checker: Checker, call: CallExpression): readonly Expression[] | undefined {
	if (COMPOSERS.has(boundaryReference(checker, call.expression) ?? "")) {
		return call.arguments;
	}
	if (isCallExpression(call.expression) && COMPOSERS.has(boundaryReference(checker, call.expression.expression) ?? "")) {
		return [...call.expression.arguments, ...call.arguments];
	}
	if (isPropertyAccessExpression(call.expression) && call.expression.name.text === "pipe") {
		const composers = call.arguments.filter(
			(argument) => isCallExpression(argument) && COMPOSERS.has(boundaryReference(checker, argument.expression) ?? ""),
		);
		if (composers.length > 0) {
			return [call.expression.expression, ...composers.flatMap((composer) => (isCallExpression(composer) ? [...composer.arguments] : []))];
		}
	}
	return undefined;
}

function closedEffect(checker: Checker, node: Node): boolean {
	const brand = typeAt(checker, node).getProperty("~effect/Effect");
	const requirement = brand === undefined ? undefined : typeOf(checker, brand).getProperty("_R");
	const type = requirement === undefined ? undefined : typeOf(checker, requirement).getCallSignatures()[0]?.getReturnType();
	return type !== undefined && (type.flags & TypeFlags.Never) !== 0;
}

function layerProvision(checker: Checker, node: Node): boolean {
	return (
		isCallExpression(node)
		&& effectApi(checker, node.expression, "provide")
		&& node.arguments.some((argument) => typeAt(checker, argument).getProperty("~effect/Layer") !== undefined)
	);
}

function fullyProvided(checker: Checker, value: Node): boolean {
	let provided = false;
	for (let ancestor: Node | undefined = value.parent; ancestor !== undefined; ancestor = ancestor.parent) {
		if (!isCallExpression(ancestor)) {
			continue;
		}
		provided ||= layerProvision(checker, ancestor) || ancestor.arguments.some((argument) => layerProvision(checker, argument));
		if (provided && closedEffect(checker, ancestor)) {
			return true;
		}
	}
	return false;
}

export function composedContext(checker: Checker, environment: Expression, seen = new Set<Node>()): boolean {
	const value = resolvedValue(checker, environment);
	if (seen.has(value)) {
		return false;
	}
	seen.add(value);
	const acquisition = isYieldExpression(value) ? value.expression : value;
	if (acquisition === undefined || !isCallExpression(acquisition)) {
		return false;
	}
	const reference = boundaryReference(checker, acquisition.expression);
	const inputs = compositionInputs(checker, acquisition);
	if (inputs !== undefined) {
		return inputs.some((argument) => composedContext(checker, argument, seen));
	}
	if (["effect.Layer.build", "effect/Layer.build", "effect.Layer.buildWithScope", "effect/Layer.buildWithScope"].includes(reference ?? "")) {
		return true;
	}
	return effectApi(checker, acquisition.expression, "context") && fullyProvided(checker, value);
}
