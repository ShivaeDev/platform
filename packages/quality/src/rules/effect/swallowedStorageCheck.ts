import { Effect } from "effect";
import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isSpreadAssignment,
	type Node,
} from "typescript/ast";
import type { Checker, Type } from "typescript/sync";
import { isUnionOrIntersection } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { propertyOf, signatureAt, typeAt, typeOf } from "#compiler/symbols.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Finding, SourceFile } from "#rule.ts";
import { effectName } from "#rules/effect/failureOperations.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const SWALLOWS = /^(?:ignore|ignoreCause|option|orElseSucceed)$/u;
const NAMES_SWALLOW = /\b(?:ignore|ignoreCause|option|orElseSucceed)\b/u;

const MESSAGE =
	'Turns a database that cannot be reached into an answer, so a person sees an empty list or a missing row. Let this failure pass: the server answers it with ServiceUnavailable. Catch only the reason you can answer, with Effect.catchTag or Effect.catchNoSuchElement. For work that may fail without harm, write Effect.ignore({ log: "Warn" }).';

function swallower(checker: Checker, node: Node): string | undefined {
	const name = effectName(checker, isCallExpression(node) ? node.expression : node);
	return name !== undefined && SWALLOWS.test(name) ? name : undefined;
}

function logs(node: Node): boolean {
	const options = isCallExpression(node) ? node.arguments.at(-1) : undefined;
	return (
		options !== undefined
		&& isObjectLiteralExpression(options)
		&& options.properties.some((property) => !isSpreadAssignment(property) && property.name.getText() === "log")
	);
}

function returned(type: Type | undefined): Type | undefined {
	return type?.getCallSignatures()[0]?.getReturnType();
}

function memberType(checker: Checker, type: Type | undefined, name: string): Type | undefined {
	const property = type === undefined ? undefined : propertyOf(type, name);
	return property === undefined ? undefined : typeOf(checker, property);
}

function includesSqlError(type: Type | undefined): boolean {
	if (type === undefined) {
		return false;
	}
	return isUnionOrIntersection(type) ? type.getTypes().some(includesSqlError) : type.getSymbol()?.name === "SqlError";
}

function failsWithSql(checker: Checker, effect: Type | undefined): boolean {
	return includesSqlError(returned(memberType(checker, memberType(checker, effect, "~effect/Effect"), "_E")));
}

// What a step of a pipe takes stands in the type that the pipe gave its parameter.
function stepInput(checker: Checker, pipe: CallExpression, step: number): Type | undefined {
	const parameter = signatureAt(checker, pipe)?.getParameters()[step];
	const taken = parameter === undefined ? undefined : typeOf(checker, parameter).getCallSignatures()[0]?.getParameters()[0];
	return taken === undefined ? undefined : typeOf(checker, taken);
}

function pipes(callee: Expression): boolean {
	return isPropertyAccessExpression(callee) ? callee.name.text === "pipe" : isIdentifier(callee) && callee.text === "pipe";
}

function swallowed(checker: Checker, call: CallExpression): readonly Node[] {
	if (pipes(call.expression)) {
		return call.arguments.filter(
			(step, index) => swallower(checker, step) !== undefined && !logs(step) && failsWithSql(checker, stepInput(checker, call, index)),
		);
	}
	const [effect] = call.arguments;
	return effect !== undefined && swallower(checker, call) !== undefined && !logs(call) && failsWithSql(checker, typeAt(checker, effect))
		? [call]
		: [];
}

export function swallowedStorageCheck() {
	return Effect.succeed({
		checks: ({ path, text }: SourceFile) => !isTestCode(path) && NAMES_SWALLOW.test(text),
		findings: (files: readonly ProgramFile[], { checker }: PackageProgram): readonly Finding[] =>
			files.flatMap((file) =>
				nodesWhere(file.tree, isCallExpression)
					.flatMap((call) => swallowed(checker, call))
					.map((node) => findingAt(file, node, MESSAGE)),
			),
	});
}
