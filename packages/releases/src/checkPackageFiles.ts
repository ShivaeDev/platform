import { posix } from "node:path";
import { Effect } from "effect";
import { ReleaseError } from "#error.ts";
import type { WorkspacePackage } from "#model.ts";

export const checkPackageFiles = Effect.fn("Releases.checkPackageFiles")(function* (packages: readonly WorkspacePackage[]) {
	for (const { directory, manifest } of packages) {
		if (manifest.private || manifest.files === undefined || manifest.files.some((pattern) => posix.matchesGlob("CHANGELOG.md", pattern))) {
			continue;
		}
		return yield* new ReleaseError({
			message: `${manifest.name}: ${directory}/package.json files leaves CHANGELOG.md out of the npm tarball. Add "CHANGELOG.md" to files.`,
		});
	}
});
