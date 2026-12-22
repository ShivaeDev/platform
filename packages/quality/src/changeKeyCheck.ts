import { type CallExpression, isCallExpression, type Node } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { changeKeyApi, NAMES_CHANGES } from "#changeKeyApi.ts";
import { changeKeyLiterals } from "#changeKeyLiterals.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import type { Finding, SourceFile } from "#rule.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const GUIDANCE =
	"Names a change collection or bucket with a literal. Import its owner's declaration and use its name, list, item or bucket key instead.";

function literalNames(checker: Checker, call: CallExpression): readonly Node[] {
	const api = changeKeyApi(checker, call.expression);
	const argument = call.arguments[api === "mutation" && call.arguments.length > 1 ? 1 : 0];
	return api === undefined || argument === undefined ? [] : changeKeyLiterals(argument, api === "name");
}

function findingsIn(files: readonly ProgramFile[], { checker }: PackageProgram): readonly Finding[] {
	return files.flatMap((file) =>
		nodesWhere(file.tree, isCallExpression)
			.filter((call) => call.arguments.some((argument) => changeKeyLiterals(argument).length > 0))
			.flatMap((call) => literalNames(checker, call))
			.map((literal) => findingAt(file, literal, GUIDANCE)),
	);
}

export function changeKeyCheck() {
	return Effect.succeed({ checks: ({ text }: SourceFile) => NAMES_CHANGES.test(text), findings: findingsIn });
}
