import { Effect, Schema } from "effect";
import { biomeConfigs, type Chain } from "#biome/configs.ts";
import { biomeExceptionHint, missingBiomeFiles } from "#exceptions/biomeFindings.ts";
import { defineRule, type Finding } from "#rule.ts";
import { ConsumerDeclaration } from "#rules/suppressions/biome/ConsumerDeclaration.ts";
import { matches, type Scoped, scoped, scopeText } from "#rules/suppressions/biome/declarations.ts";
import { IMPORT_LIST, ownImportLists, type Weakening, weakeningsOf } from "#rules/suppressions/biome/weakenings.ts";

interface Shipped extends Scoped {
	readonly specifier: string;
}

function shippedBy({ base, layers }: Chain): readonly Shipped[] {
	return layers.flatMap(({ preset }) =>
		preset === undefined
			? []
			: preset.declared.map(({ includes, rule }) => ({ includes: includes.map((glob) => scoped(base, glob)), rule, specifier: preset.specifier })),
	);
}

function undeclared({ includes, layer, line, rule }: Weakening, configFile: string): Finding {
	return layer.preset === undefined
		? {
				file: layer.path,
				line,
				message: `Weakens "${rule}" for ${scopeText(includes)} without a declaration. Repair the code and remove the weakening setting.${Schema.is(ConsumerDeclaration)({ includes, reason: "Permanent exception.", rule }) ? biomeExceptionHint(includes, rule, configFile) : ""}`,
				subject: rule,
			}
		: {
				file: layer.preset.file,
				line: layer.preset.line,
				message: `Extends "${layer.preset.specifier}", which weakens "${rule}" for ${scopeText(includes)} without a declaration. Repair the code and restore the check in the preset.`,
				subject: rule,
			};
}

const OWN_IMPORT_LIST = `Sets "${IMPORT_LIST}". A list here replaces the preset's list, so the imports the preset restricts are no longer reported. Remove the setting and declare the import border as a fence in quality.fences.config.ts.`;

export const biomeOverrides = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const { chains, problems } = yield* biomeConfigs(inputs);
			const shipped = chains.flatMap(shippedBy);
			function covered(weakening: Weakening): boolean {
				return shipped.some((declaration) => matches(declaration, weakening));
			}
			return [
				...problems,
				...(yield* missingBiomeFiles(inputs)),
				...chains
					.flatMap(weakeningsOf)
					.filter((weakening) => !covered(weakening))
					.map((weakening) => undeclared(weakening, inputs.configFile ?? "quality.config.ts")),
				...chains.flatMap(ownImportLists).map((setting) => ({ ...setting, message: OWN_IMPORT_LIST, subject: IMPORT_LIST })),
			];
		}),
	description:
		"A Biome setting that turns a check off or down, or keeps files out of it, hides findings for every file it covers. Repair the code and remove the weakening setting.",
	id: "suppressions/biome-overrides",
	registrable: false,
});
