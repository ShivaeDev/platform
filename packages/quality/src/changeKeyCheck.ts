import { isCallExpression } from "@typescript/native/ast";
import { Effect } from "effect";
import { changeKeyApi, NAMES_CHANGES } from "#changeKeyApi.ts";
import { changeKeyLiterals } from "#changeKeyLiterals.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import type { Finding, SourceFile } from "#rule.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

function findingsIn(files: readonly ProgramFile[], { checker }: PackageProgram): readonly Finding[] {
	return files.flatMap((file) =>
		nodesWhere(file.tree, isCallExpression)
			.filter((call) => call.arguments.some((argument) => changeKeyLiterals(argument).length > 0))
			.flatMap((call) => {
				const api = changeKeyApi(checker, call.expression);
				const argument = call.arguments[api === "mutation" && call.arguments.length > 1 ? 1 : 0];
				return api === undefined || argument === undefined
					? []
					: changeKeyLiterals(argument, api === "name").map((literal) =>
							findingAt(
								file,
								literal,
								"Names a change collection or bucket with a literal. Import its owner's declaration and use its name, list, item or bucket key instead.",
							),
						);
			}),
	);
}

export function changeKeyCheck() {
	return Effect.succeed({ checks: ({ text }: SourceFile) => NAMES_CHANGES.test(text), findings: findingsIn });
}
