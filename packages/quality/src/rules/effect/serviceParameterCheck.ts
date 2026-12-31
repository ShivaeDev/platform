import { Effect } from "effect";
import { inNonEffectFolder } from "#config/nonEffectFolders.ts";
import { isTestSupport } from "#naming/testName.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { serviceFindings } from "#rules/effect/serviceFindings.ts";

export function serviceParameterCheck({ nonEffectFolders = [] }: RuleInputs) {
	return Effect.succeed({
		checks: ({ path }: SourceFile) => !(isTestSupport(path) || inNonEffectFolder(path, nonEffectFolders)),
		findings: serviceFindings,
	});
}
