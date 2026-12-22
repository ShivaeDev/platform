import { isCallExpression } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { readModules } from "#compiler/readModules.ts";
import { inTestSupport } from "#naming/unsafeFolders.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { failureFindings } from "#rules/effect/failureFindings.ts";
import { parses } from "#rules/parse.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

function handlesFailures(file: SourceFile): boolean {
	return parses(file) && /\b(?:catch|catchAll|catchCause|catchAllCause|retry|forever|option|orElseSucceed)\b/u.test(file.text);
}

// A pipe inside another reports the operation both contain once.
function failuresIn(checker: Checker, file: ProgramFile): readonly Finding[] {
	const found = new Map<string, Finding>();
	for (const call of nodesWhere(file.tree, isCallExpression)) {
		for (const { message, node } of failureFindings(checker, call, inTestSupport(file.path))) {
			found.set(`${String(node.pos)}:${message}`, findingAt(file, node, message));
		}
	}
	return [...found.values()];
}

export const failureHonesty = defineRule({
	check: (inputs) =>
		readModules(inputs.root, inputs.sources.filter(handlesFailures), (files, { checker }) => files.flatMap((file) => failuresIn(checker, file))),
	description:
		"Keep failures typed and observable: no forked forever/orDie loops, retry({ while }) without times or a pacing Schedule, blanket catch-to-success, or FileSystem option/orElseSucceed. Catch a named reason, use a Schedule that paces retries or model an explicit unavailable state. In test-support/, a blanket catch whose handler derives its value from the caught error is a readout translation and is accepted. No config exceptions or inline suppressions; baseline existing debt.",
	id: "effect/failure-honesty",
	registrable: false,
});
