import { Effect } from "effect";
import { fileExclusions } from "#biome/exceptionConfig.ts";
import { biomeReport, type Diagnostic } from "#biome/report.ts";
import { childStarted } from "#engine/childStarted.ts";
import { isTestSupport } from "#naming/testName.ts";
import { inAdapters } from "#naming/unsafeFolders.ts";
import type { RuleInputs } from "#rule.ts";

const PLUGGED = /\.[cm]?[jt]sx?$/u;

function located(diagnostic: Diagnostic): string {
	const { end, path, start } = diagnostic.location;
	return JSON.stringify([path, start, end, diagnostic.message]);
}

export const liftedDiagnostics = Effect.fn("Biome.liftedDiagnostics")(function* ({
	collectsEvidence,
	exceptions = [],
	nonEffectFolders,
	owned,
	sources,
	root,
}: RuleInputs) {
	const adapters = sources.map((source) => source.path).filter((path) => inAdapters(path) && !isTestSupport(path) && PLUGGED.test(path));
	if (collectsEvidence !== true || adapters.length === 0) {
		yield* childStarted();
		return [];
	}
	const args = ["lint", "--only=plugin", "--no-errors-on-unmatched"];
	return (yield* biomeReport(root, args, adapters, { exceptions: fileExclusions(exceptions), liftAdapters: true, nonEffectFolders, owned }))
		.diagnostics;
});

// What a plugin reports in adapters/ only once its folder exemption is lifted is evidence that a module belongs there; the unconditional bans are in the run's own report too and cancel out.
export function evidenceIn(kept: readonly Diagnostic[], lifted: readonly Diagnostic[]): readonly Diagnostic[] {
	const left = new Map<string, number>();
	for (const diagnostic of kept) {
		left.set(located(diagnostic), (left.get(located(diagnostic)) ?? 0) + 1);
	}
	return lifted.filter((diagnostic) => {
		const count = left.get(located(diagnostic)) ?? 0;
		left.set(located(diagnostic), count - 1);
		return count <= 0;
	});
}
