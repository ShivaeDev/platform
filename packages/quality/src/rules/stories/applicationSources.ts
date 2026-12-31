import { posix } from "node:path";
import { Effect } from "effect";
import { manifestFiles, readPackageManifest } from "#manifestInventory.ts";
import { isApplication } from "#manifests/entryPoints.ts";
import { isTestCode } from "#naming/testName.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";

// The code of applications that a rule asks for, without tests. A package that others install decides for itself.
export const applicationSources = Effect.fn("Rules.applicationSources")(function* (inputs: RuleInputs, asked: (source: SourceFile) => boolean) {
	const manifests = yield* Effect.forEach(manifestFiles(inputs), (path) =>
		Effect.map(readPackageManifest(inputs.readText, path), (manifest) => [posix.dirname(path), isApplication(manifest)] as const),
	);
	const applications = new Map(manifests);
	function inApplication(directory: string): boolean {
		return applications.get(directory) ?? (directory !== "." && inApplication(posix.dirname(directory)));
	}
	return inputs.sources.filter((source) => asked(source) && !isTestCode(source.path) && inApplication(posix.dirname(source.path)));
});
