import type { StaleBaselineEntry } from "#baseline/compare.ts";
import { SHARD_NAME } from "#baseline/shards.ts";
import type { Outcome } from "#engine/evaluate.ts";
import type { StaleRegistryEntry } from "#exceptions/registry.ts";
import { plural } from "#report/plural.ts";

function section(label: string, file: string, guidance: string, lines: readonly string[]): readonly string[] {
	return lines.length === 0
		? []
		: [[`${label} ${file}: ${plural(lines.length, "stale entry", "stale entries")}`, `  ${guidance}`, ...lines].join("\n")];
}

function baselineLine({ entry, problem }: StaleBaselineEntry): string {
	return `  ${entry.rule} ${entry.file} ${problem}.`;
}

function registryLine({ entry, problem }: StaleRegistryEntry): string {
	return `  ${entry.rule} ${entry.file}${entry.subject === undefined ? "" : ` (${entry.subject})`} ${problem}.`;
}

export function staleSections(outcome: Outcome, exceptions: string): readonly string[] {
	return [
		...section("error", SHARD_NAME, "Drop unknown rules with `quality baseline prune`.", outcome.staleBaseline.map(baselineLine)),
		...section("note", SHARD_NAME, "These pass. Lower them with `quality baseline prune`.", outcome.looseBaseline.map(baselineLine)),
		...section(
			"error",
			exceptions,
			"Every registered exception must still apply. Remove the entries whose exception is gone.",
			outcome.staleRegistry.map(registryLine),
		),
	];
}
