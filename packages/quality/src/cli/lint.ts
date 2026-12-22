import { Console, Effect, Path } from "effect";
import { withHeavyLock } from "@shivaedev/heavy-lock/withHeavyLock.ts";
import { runSet } from "#cli/runSet.ts";
import { evaluate, passes } from "#engine/evaluate.ts";
import { openSession, type RunSet } from "#engine/session.ts";
import { GateFailed, SetupFailure } from "#failure.ts";
import { render } from "#report/render.ts";
import { runSetLine } from "#report/runSetLine.ts";

export const lint = Effect.fn("Cli.lint")(
	function* (cwd: string, config: string | undefined, requested: RunSet | undefined, rules: readonly string[]) {
		const { relative } = yield* Path.Path;

		const set = yield* runSet(requested);
		const session = yield* openSession(cwd, config, set, rules);
		const evaluated = evaluate(session.violations, session.registry, session.baseline.entries, session.config);
		const outcome = { ...evaluated, staleRegistry: [...evaluated.staleRegistry, ...session.staleRegistry] };
		const context = {
			baseline: session.config.baseline,
			checked: session.inventory.sources.length,
			descriptions: new Map(session.config.active.map((rule) => [rule.id, rule.description])),
			exceptions: `${relative(session.config.root, session.config.file)} exceptions`,
		};
		const halves = session.config.active.flatMap((rule) => (rule.deepHalf === undefined ? [] : [`${rule.id} ${rule.deepHalf.name}`]));
		const deep = [
			...(set === "full" ? session.config.active.filter((rule) => rule.depth === "deep").map((rule) => rule.id) : session.config.skipped),
			...halves,
		];
		yield* Console.log(
			[
				render(outcome, context),
				...(rules.length === 0 ? runSetLine(set, deep, config) : [`quality: checked only ${rules.join(", ")}, not the whole gate.`]),
			].join("\n\n"),
		);
		if (!passes(outcome)) {
			return yield* new GateFailed();
		}
	},
	(effect) =>
		withHeavyLock(effect, { command: "quality lint" }).pipe(
			Effect.catchTag("HeavyLockError", (cause) => new SetupFailure({ cause, message: cause.message })),
		),
);
