import { Effect } from "effect";
import { collectPackageNotes } from "#collectPackageNotes.ts";
import { ReleaseError } from "#error.ts";
import type { Release, ReleasePlan } from "#model.ts";

export const collectChangelog = Effect.fn("Releases.collectChangelog")(function* (
	previous: string,
	release: Release,
	plan: ReleasePlan,
	date: string,
	dependencies: readonly string[],
) {
	if (!previous.startsWith("# Changelog\n") || /^## Unreleased\s*$/mu.test(previous)) {
		return yield* new ReleaseError({ message: `${release.name}: use a '# Changelog' title and move Unreleased notes into .changeset/*.md.` });
	}
	if (new RegExp(`^## ${release.to.replaceAll(".", "\\.")}(?: - |$)`, "mu").test(previous)) {
		return yield* new ReleaseError({
			message: `${release.name}: version ${release.to} already has notes; restore the package version and rerun releases apply.`,
		});
	}
	const notes = yield* collectPackageNotes(release, plan, dependencies);
	const history = previous.slice("# Changelog\n".length).trimStart();
	return `# Changelog\n\n## ${release.to} - ${date}\n\n${notes}${history === "" ? "" : `\n${history}`}`;
});
