import { isCallExpression } from "typescript/ast";
import type { Checker } from "typescript/sync";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { readModules } from "#compiler/readModules.ts";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { failureFindings } from "#rules/effect/failureFindings.ts";
import { packageFindings } from "#rules/packageFindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

function handlesFailures(file: SourceFile): boolean {
	return /\b(?:catch|catchCause|retry|forever|option|orElseSucceed)\b/u.test(file.text);
}

// A pipe inside another reports the operation both contain once.
function failuresIn(checker: Checker, file: ProgramFile): readonly Finding[] {
	const found = new Map<string, Finding>();
	for (const call of nodesWhere(file.tree, isCallExpression)) {
		for (const { message, node } of failureFindings(checker, call, isTestSupport(file.path))) {
			found.set(`${String(node.pos)}:${message}`, findingAt(file, node, message));
		}
	}
	return [...found.values()];
}

export const failureHonesty = defineRule({
	check: (inputs) => readModules(inputs.sources.filter(handlesFailures), (files, { checker }) => files.flatMap((file) => failuresIn(checker, file))),
	deepHalf: { check: (inputs) => packageFindings(inputs, "effect/failure-honesty"), name: "typed half" },
	description:
		"Keep failures typed and observable. Catch a named reason, use a Schedule that paces retries or model an explicit unavailable state.\n\nNo forked forever/orDie loops, retry({ while }) without times or a pacing Schedule, blanket catch-to-success, FileSystem option/orElseSucceed, option on a repository's findById, or option, orElseSucceed and an ignore without a log where the database can fail (in the typed half). In test-support/, a blanket catch whose handler derives its value from the caught error is a readout translation and is accepted. No config exceptions or inline suppressions.",
	id: "effect/failure-honesty",
	registrable: false,
});
