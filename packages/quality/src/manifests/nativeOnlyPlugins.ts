import { Effect } from "effect";
import { DEPENDENCY_FIELDS, dependencyNames, installedManifest } from "#manifests/entryPoints.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs } from "#rule.ts";

// An application that needs this command is a phone app.
export const CAPACITOR = "@capacitor/cli";

function hasNoPageCode({ capacitor, exports, main }: PackageManifest): boolean {
	return capacitor !== undefined && main === undefined && exports === undefined;
}

// Capacitor links every plugin the application lists, so one with native code alone does its work although nothing could import it.
export const nativeOnlyPlugins = Effect.fn("Manifests.nativeOnlyPlugins")(function* (
	inputs: Pick<RuleInputs, "readText">,
	directory: string,
	manifest: PackageManifest,
	workspace: ReadonlyMap<string, string>,
) {
	const names = [...new Set(DEPENDENCY_FIELDS.flatMap((field) => dependencyNames(manifest, field)))];
	return yield* Effect.filter(names, (name) =>
		Effect.map(installedManifest(inputs, directory, name, workspace), (installed) => installed !== undefined && hasNoPageCode(installed)),
	);
});
