import { runKnip } from "#adapters/knip/run.ts";
import { defineRule } from "#rule.ts";

export const unusedCode = defineRule({
	check: runKnip,
	description:
		"Reports unused files, exports and package dependencies through knip. Reach code from declared entry points or remove it; list a file that is only started by its path in entries in quality.config.ts. Record existing debt in the baseline.",
	id: "code/unused",
	needs: "child-process",
	registrable: false,
});
