import { type CallExpression, isCallExpression } from "@typescript/native/ast";
import type { Checker, Type } from "@typescript/native/sync";
import { Effect } from "effect";
import { isUnionOrIntersection } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { propertyOf, typeAt } from "#compiler/symbols.ts";
import { composedContext } from "#composedContext.ts";
import type { Finding, RuleInputs, SourceFile } from "#rule.ts";
import { skipsUnsafeFolder } from "#rules/unsafeFindings.ts";
import { effectApi } from "#serviceModelSyntax.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const RUNNERS = ["provideContext", "runPromiseWith", "runForkWith"];
const NAMES_PROVIDER = /\b(?:provide|provideContext|runPromiseWith|runForkWith)\b/u;

function context(type: Type): boolean {
	return isUnionOrIntersection(type) ? type.getTypes().some(context) : propertyOf(type, "~effect/Context") !== undefined;
}

function reprovides(checker: Checker, call: CallExpression): boolean {
	const environment = call.arguments.at(-1);
	return (
		RUNNERS.some((name) => effectApi(checker, call.expression, name))
		|| (environment !== undefined && effectApi(checker, call.expression, "provide") && context(typeAt(checker, environment)))
	);
}

function composes(checker: Checker, call: CallExpression): boolean {
	const environment = call.arguments.at(-1);
	return environment !== undefined && composedContext(checker, environment);
}

function findingsIn(files: readonly ProgramFile[], { checker }: PackageProgram): readonly Finding[] {
	return files.flatMap((file) =>
		nodesWhere(file.tree, isCallExpression)
			.filter((call) => reprovides(checker, call) && !composes(checker, call))
			.map((call) =>
				findingAt(
					file,
					call,
					"Do not re-provide a captured Effect context in core code. Declare service requirements once and yield dependencies and the caller from the environment. Register the Layer at the host; put runtime bridges in adapters/ or test-support/.",
				),
			),
	);
}

export function contextCaptureCheck(inputs: RuleInputs) {
	return Effect.succeed({
		checks: ({ path, text }: SourceFile) => !skipsUnsafeFolder(inputs, path) && NAMES_PROVIDER.test(text),
		findings: findingsIn,
	});
}
