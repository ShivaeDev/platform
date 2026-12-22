import { Console, Effect } from "effect";
import { fixAscii } from "#cli/fixAscii.ts";
import { loadConfig } from "#config/load.ts";
import { scan } from "#engine/session.ts";
import { GateFailed, SetupFailure } from "#failure.ts";
import type { RuleServices } from "#rule.ts";

const GROUPED =
	"Consecutive assertions stop on the first failure; outcomes constructs rows eagerly, then lazily invokes each readout callback in row order before the grouped assertion. Rewrite these stories by hand to review that change in evaluation and failure order.";

export const fixRule = Effect.fn("Cli.fixRule")(function* (
	cwd: string,
	configPath: string | undefined,
	rules: readonly string[],
): Effect.fn.Return<void, SetupFailure | GateFailed, RuleServices> {
	const config = yield* loadConfig(cwd, configPath);
	const unsupported = rules.find((rule) => rule !== "files/ascii");
	if (unsupported !== undefined) {
		return yield* new SetupFailure({
			message: `No safe mechanical fix for ${unsupported}.${unsupported === "tests/grouped-outcomes" ? ` ${GROUPED}` : " Repair its findings by hand."}`,
		});
	}
	yield* fixAscii(config);
	const remaining = (yield* scan({ ...config, active: config.active.filter((rule) => rules.includes(rule.id)) })).violations;
	for (const finding of remaining) {
		yield* Console.log(`${finding.file}:${finding.line ?? 1} ${finding.rule}: ${finding.message}`);
	}
	if (remaining.length > 0) {
		return yield* new GateFailed();
	}
});
