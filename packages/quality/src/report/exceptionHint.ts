import { isFamily, type RuleIndex, registrable, type Violation } from "#engine/violation.ts";

const BIOME_RULE = /^biome\/(?:lint|assist)\/[a-zA-Z]+\/[a-zA-Z]+$/u;

export function exceptionHint(rules: RuleIndex, configFile: string, { file, rule, subject }: Violation): string | undefined {
	if (!(BIOME_RULE.test(rule) || registrable(rules, rule))) {
		return undefined;
	}
	const shape = JSON.stringify({
		files: [file],
		reason: "Explain why this exception is permanent.",
		rules: [rule],
		...(isFamily(rules, rule) ? {} : { subject }),
	});
	return `For a permanent exception, add to exceptions in ${configFile}: ${shape}.`;
}
