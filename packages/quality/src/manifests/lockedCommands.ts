import { Effect } from "effect";
import { installedManifest } from "#manifests/entryPoints.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs } from "#rule.ts";

const LOCKED = /(?:^|[\s;&|])heavy-lock\s+(?:--\s+)?(?<command>[\w.-]+)/gu;

function commandNames({ bin, name }: PackageManifest): readonly string[] {
	return typeof bin === "string" ? [(name ?? "").replace(/^@[^/]*\//u, "")] : Object.keys(bin ?? {});
}

// Knip reads the command of a script, not the one that heavy-lock starts for it.
export const lockedCommands = Effect.fn("Manifests.lockedCommands")(function* (
	inputs: Pick<RuleInputs, "readText">,
	directory: string,
	manifest: PackageManifest,
	workspace: ReadonlyMap<string, string>,
) {
	const started = new Set(
		Object.values(manifest.scripts ?? {}).flatMap((script) => [...script.matchAll(LOCKED)].map(({ groups }) => groups?.command)),
	);
	if (started.size === 0) {
		return [];
	}
	return yield* Effect.filter(Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }), (name) =>
		Effect.map(installedManifest(inputs, directory, name, workspace), (installed) =>
			commandNames(installed ?? {}).some((command) => started.has(command)),
		),
	);
});
