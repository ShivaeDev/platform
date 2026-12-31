import { Effect, Path } from "effect";
import type { ResolvedConfig } from "#config/load.ts";
import type { ReportContext } from "#report/render.ts";

export const reportContext = Effect.fn("Report.reportContext")(function* (config: ResolvedConfig, checked: number, alone = false) {
	const { relative } = yield* Path.Path;

	return {
		alone,
		checked,
		configFile: relative(config.root, config.file),
		descriptions: new Map(config.active.map((rule) => [rule.id, rule.description])),
		rules: config,
	} satisfies ReportContext;
});
