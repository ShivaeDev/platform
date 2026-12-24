import { Console, Effect } from "effect";
import { biomeReport } from "#biome/report.ts";
import { withoutScanner } from "#biome/scannerRules.ts";
import type { ResolvedConfig } from "#config/load.ts";
import { readBaseline } from "#engine/baselineFile.ts";
import { evaluate, type Outcome, passes } from "#engine/evaluate.ts";
import type { Violation } from "#engine/violation.ts";
import { registryEntries } from "#exceptions/registryEntries.ts";
import { setupFailure } from "#failure.ts";
import { gitOrFail } from "#git/command.ts";
import { stagedComments } from "#hooks/stagedComments.ts";
import { withStagedContent } from "#hooks/withStagedContent.ts";
import { renderFindings } from "#report/render.ts";
import { reportContext } from "#report/reportContext.ts";
import { failingFindings } from "#rules/biome.ts";

const BIOME = ["check", "--files-ignore-unknown=true", "--no-errors-on-unmatched"];

function pathsOf(output: string): readonly string[] {
	return output.split("\0").filter((path) => path !== "");
}

export const stagedCheck = Effect.fn("Hooks.stagedCheck")(function* (config: ResolvedConfig) {
	const staged = pathsOf(yield* gitOrFail(config.root, ["diff", "--cached", "--name-only", "--relative", "--diff-filter=d", "-z"]));
	const unstaged = new Set(pathsOf(yield* gitOrFail(config.root, ["diff", "--name-only", "--relative", "-z"])));
	const edited = staged.filter((path) => unstaged.has(path));
	yield* Console.log(
		`quality: checking ${staged.length === 1 ? "the staged file" : `the ${staged.length} staged files`} with Biome and the comment rules.`,
	);
	const [report, comments] =
		staged.length === 0
			? [{ diagnostics: [] }, []]
			: yield* withStagedContent(
					config.root,
					edited,
					Effect.all(
						[
							biomeReport(config.root, BIOME, staged, { ...config, exceptions: [...config.exceptions, ...withoutScanner] }),
							stagedComments(config, staged),
						],
						{ concurrency: "unbounded" },
					),
				).pipe(Effect.mapError(setupFailure));
	const findings = failingFindings(report.diagnostics);
	const violations = [...findings.map((finding): Violation => ({ ...finding, rule: `biome/${finding.subject ?? "internal"}` })), ...comments];
	const baseline = yield* readBaseline(config);
	const evaluated = evaluate(violations, registryEntries(config.exceptions), baseline.entries, config);
	const outcome: Outcome = { ...evaluated, looseBaseline: [], staleBaseline: [], staleRegistry: [], unsplitBaseline: [] };
	yield* Console.log(renderFindings(outcome, yield* reportContext(config, staged.length)));
	return passes(outcome);
});
