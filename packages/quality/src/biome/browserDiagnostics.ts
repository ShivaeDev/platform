import { resolve } from "node:path";
import { Effect } from "effect";
import type { Diagnostic } from "#biome/report.ts";

const BASELINE = "lint/suspicious/useBaseline";

export const browserDiagnostics = Effect.fn("Biome.browserDiagnostics")(function* (root: string, diagnostics: readonly Diagnostic[]) {
	if (!diagnostics.some(({ category }) => category === BASELINE)) {
		return diagnostics;
	}
	// The browser data is 20 MB, which a run without such a finding should not wait for.
	const { browserDiagnostic } = yield* Effect.promise(() => import("#biome/browserDiagnostic.ts"));
	return diagnostics.flatMap((diagnostic) => {
		const { path } = diagnostic.location;
		if (diagnostic.category !== BASELINE || path === undefined) {
			return [diagnostic];
		}
		const recognized = browserDiagnostic(diagnostic, resolve(root, path));
		return recognized === undefined ? [] : [recognized];
	});
});
