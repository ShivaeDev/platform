import { Effect, Schema } from "effect";
import { biomeConfigs } from "#biome/configs.ts";
import { biomeExceptionHint, missingBiomeFiles } from "#exceptions/biomeFindings.ts";
import { defineRule, type Finding } from "#rule.ts";
import { ConsumerDeclaration } from "#rules/suppressions/biome/ConsumerDeclaration.ts";
import { scopeText } from "#rules/suppressions/biome/declarations.ts";
import { IMPORT_LIST, ownImportLists, type Weakening, weakeningsOf } from "#rules/suppressions/biome/weakenings.ts";

function undeclared({ file, includes, line, rule }: Weakening, configFile: string): Finding {
	return {
		file,
		line,
		message: `Weakens "${rule}" for ${scopeText(includes)} without a declaration. Repair the code and remove the weakening setting.${Schema.is(ConsumerDeclaration)({ includes, reason: "Permanent exception.", rule }) ? biomeExceptionHint(includes, rule, configFile) : ""}`,
		subject: rule,
	};
}

const OWN_IMPORT_LIST = `Sets "${IMPORT_LIST}". A list here replaces the preset's list, so the imports the preset restricts are no longer reported. Remove the setting and declare the import border as a fence in quality.fences.config.ts.`;

export const biomeOverrides = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const { configs, problems } = yield* biomeConfigs(inputs);
			return [
				...problems,
				...(yield* missingBiomeFiles(inputs)),
				...configs.flatMap(weakeningsOf).map((weakening) => undeclared(weakening, inputs.configFile ?? "quality.config.ts")),
				...configs.flatMap(ownImportLists).map((setting) => ({ ...setting, message: OWN_IMPORT_LIST, subject: IMPORT_LIST })),
			];
		}),
	description:
		"A Biome setting that turns a check off or down, or keeps files out of it, hides findings for every file it covers. Repair the code and remove the weakening setting.",
	id: "suppressions/biome-overrides",
	registrable: false,
});
