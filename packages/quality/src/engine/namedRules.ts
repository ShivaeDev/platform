import { Effect } from "effect";
import type { ResolvedConfig } from "#config/load.ts";
import type { Session } from "#engine/session.ts";
import { covers, unknownRules } from "#engine/violation.ts";
import { SetupFailure } from "#failure.ts";

function named(ids: readonly string[], rule: string): boolean {
	return ids.some((id) => covers(id, rule));
}

// A rule that judges the findings of the others is only right when they all run.
export const withNamedRules = Effect.fn("Engine.withNamedRules")(function* (config: ResolvedConfig, ids: readonly string[]) {
	const unknown = unknownRules(config, ids);
	if (unknown.length > 0) {
		return yield* new SetupFailure({ message: unknown.join("\n") });
	}
	const active = config.active.filter((rule) => ids.some((id) => covers(id, rule.id) || (rule.family && covers(rule.id, id))));
	return active.some((rule) => rule.needs === "evidence") ? config : { ...config, active };
});

// An unreadable manifest stops a rule, so it is reported whichever rule was named.
export function ofNamedRules(session: Session, ids: readonly string[]): Session {
	return {
		...session,
		baseline: { ...session.baseline, entries: session.baseline.entries.filter((entry) => named(ids, entry.rule)) },
		registry: session.registry.filter((entry) => named(ids, entry.rule)),
		staleRegistry: session.staleRegistry.filter(({ entry }) => named(ids, entry.rule)),
		violations: session.violations.filter(({ rule }) => rule === "manifests/valid" || named(ids, rule)),
	};
}
