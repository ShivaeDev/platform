import type { Edit } from "#test/edits.ts";
import { commit, git, write } from "#test/fixture.ts";
import { workspace } from "#test/workspace.ts";

export const recordedReleaseBase = workspace.trait("main", "the release records its base revision", function* ({ root }) {
	yield* write(root, ".changeset/release-base", `${yield* git(root, ["rev-parse", "HEAD"])}\n`);
});

export function mainMerged(description: string, changesets: readonly Edit[]) {
	return workspace.trait("changed", `main merges ${description}, and the release branch merges main`, function* ({ root }) {
		yield* commit(root, "Prepare release branch");
		yield* git(root, ["switch", "main"]);
		for (const { change, description: message, file } of changesets) {
			yield* write(root, file, change(undefined));
			yield* commit(root, message);
		}
		yield* git(root, ["switch", "feature"]);
		yield* git(root, ["merge", "--no-edit", "main"]);
	});
}

export function pushed(parts: readonly (Edit | "the release")[]) {
	const names = parts.map((part) => (part === "the release" ? part : part.file));
	return workspace.trait("changed", `one push to main carries ${names.join(", then ")}`, function* ({ root }) {
		yield* git(root, ["stash", "--include-untracked"]);
		for (const part of parts) {
			if (part === "the release") {
				yield* git(root, ["stash", "pop"]);
				yield* commit(root, "Release approved versions");
				continue;
			}
			yield* write(root, part.file, part.change(undefined));
			yield* commit(root, part.description);
		}
	});
}
