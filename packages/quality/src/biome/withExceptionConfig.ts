import { join } from "node:path";
import { Effect, Schema } from "effect";
import { parseConfig, relocateConfig } from "#adapters/biome/relocateConfig.ts";
import { exceptionConfig, type RulesOff } from "#biome/exceptionConfig.ts";
import { gitIgnorePatterns } from "#biome/gitIgnorePatterns.ts";
import type { BiomeOptions } from "#biome/Options.ts";
import { rootConfigText } from "#biome/rootConfigText.ts";
import { readOptionalText } from "#inventory/filesystem.ts";
import { ignoredPaths } from "#inventory/trackedPaths.ts";

const isObject = Schema.is(Schema.Record(Schema.String, Schema.Unknown));

// A group the config sets by one severity keeps it; the rules it would turn off then still run, and their findings are left to the scanner half.
function linterWithRulesOff(linter: unknown, off: RulesOff): unknown {
	const own = isObject(linter) ? linter : {};
	const ownRules = isObject(own.rules) ? own.rules : {};
	const groups = Object.entries(off).map(([group, names]) => {
		const ownGroup = ownRules[group];
		return [group, typeof ownGroup === "string" ? ownGroup : { ...(isObject(ownGroup) ? ownGroup : {}), ...names }];
	});
	return groups.length === 0 ? linter : { ...own, rules: { ...ownRules, ...Object.fromEntries(groups) } };
}

export const withExceptionConfig = Effect.fn("Biome.withExceptionConfig")(function* <TValue, TError, TRequirements>(
	root: string,
	options: BiomeOptions,
	run: (args: readonly string[]) => Effect.Effect<TValue, TError, TRequirements>,
) {
	const { includes, overrides, rules } = exceptionConfig(options.exceptions ?? []);
	const gitIgnores = gitIgnorePatterns(root, (yield* ignoredPaths(root)) ?? []);
	const { path: config, text } = yield* rootConfigText((candidate) => readOptionalText(join(root, candidate)));
	const own = yield* parseConfig(config, text ?? "{}");
	const files = isObject(own.files) ? own.files : {};
	if (
		(own.files !== undefined && !isObject(own.files))
		|| (files.includes !== undefined && !Array.isArray(files.includes))
		|| (own.overrides !== undefined && !Array.isArray(own.overrides))
	) {
		return yield* Effect.die(new Error(`Cannot merge exceptions into invalid ${config}: files, includes or overrides has the wrong shape.`));
	}
	const previousIncludes = Array.isArray(files.includes) ? files.includes : ["**"];
	const previousOverrides = Array.isArray(own.overrides) ? own.overrides : [];
	const generated = {
		...own,
		files: {
			...files,
			includes: [...previousIncludes, ...includes, ...gitIgnores, "!.worktrees"],
		},
		linter: linterWithRulesOff(own.linter, rules),
		overrides: [...previousOverrides, ...overrides],
	};
	const path = yield* relocateConfig(root, join(root, config), generated, options);
	return yield* run([`--config-path=${path}`]);
});
