import { Effect } from "effect";
import type { SourceFile } from "#rule.ts";
import { serviceFindings } from "#rules/effect/serviceFindings.ts";

export function serviceParameterCheck() {
	return Effect.succeed({
		checks: (file: SourceFile) => !/(?:^|\/)test-support\//u.test(file.path),
		findings: serviceFindings,
	});
}
