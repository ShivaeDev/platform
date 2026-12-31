import type { RunSet } from "#engine/session.ts";
import { plural } from "#report/plural.ts";

export function runSetLine(set: RunSet, deep: readonly string[], configPath: string | undefined): readonly string[] {
	if (set === "full" || deep.length === 0) {
		return [];
	}
	const selection = configPath === undefined ? "" : ` --config ${configPath}`;
	return [
		`quality: left ${plural(deep.length, "slow check")} to CI. \`quality lint --full${selection}\` runs ${deep.length === 1 ? "it" : "them"} now.`,
	];
}
