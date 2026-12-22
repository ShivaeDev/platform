import { git } from "#git.ts";
import { changeset, write } from "#test/fixture.ts";
import { workspace } from "#test/workspace.ts";

const LATER_CHANGES = {
	breaking: ["@test/core", "minor", "Breaking", "Replace the core API; migrate to the new API."],
	independent: ["@test/dev", "patch", "Fixed", "Correct independent dev behavior."],
} as const;

function mainMerges(description: string, files: readonly (keyof typeof LATER_CHANGES)[]) {
	return workspace.trait("changed", `main merges ${description} before the release enters the merge queue`, function* ({ root }) {
		yield* git(root, ["add", "."]);
		yield* git(root, ["commit", "--allow-empty", "-m", "Prepare release branch"]);
		yield* git(root, ["switch", "main"]);
		for (const file of files) {
			const [name, bump, section, note] = LATER_CHANGES[file];
			yield* write(root, `.changeset/${file}.md`, changeset({ [name]: bump }, `### ${section}\n\n- ${note}\n`));
			yield* write(root, `packages/${name.slice("@test/".length)}/index.ts`, `export const behavior = ${JSON.stringify(note)};\n`);
			yield* git(root, ["add", "."]);
			yield* git(root, ["commit", "-m", note]);
		}
		yield* git(root, ["switch", "feature"]);
		yield* git(root, ["merge", "--no-edit", "main"]);
	});
}

export const mainAdvanced = mainMerges("a breaking core change and an independent dev fix", ["breaking", "independent"]);

export const mainAdvancedOutsideRelease = mainMerges("only an independent dev fix", ["independent"]);

export const recordedReleaseBase = workspace.trait("main", "the release records its base revision", function* ({ root }) {
	const base = yield* git(root, ["rev-parse", "HEAD"]);
	yield* write(root, ".changeset/release-base", base);
});

export const squashedRelease = workspace.trait("changed", "main squash-merges the frozen release", function* ({ root }) {
	yield* git(root, ["switch", "main"]);
	yield* git(root, ["merge", "--squash", "feature"]);
	yield* git(root, ["commit", "-m", "Release approved versions"]);
});

export const baseFromReleaseBranch = workspace.trait("changed", "the recorded base points to the release commit outside main", function* ({ root }) {
	yield* write(root, ".changeset/release-base", yield* git(root, ["rev-parse", "HEAD^1"]));
});

export function pushedWithLaterChangeset(order: "after the release" | "before the release" | "in the release commit", name = "@test/dev") {
	const laterFix = changeset({ [name]: "patch" }, "### Fixed\n\n- A later fix.\n");
	return workspace.trait("changed", `one push to main carries the release commit and later.md for ${name} added ${order}`, function* ({ root }) {
		if (order === "before the release") {
			yield* write(root, ".changeset/later.md", laterFix);
			yield* git(root, ["add", ".changeset/later.md"]);
			yield* git(root, ["commit", "-m", "Add a later fix"]);
		} else if (order === "in the release commit") {
			yield* write(root, ".changeset/later.md", laterFix);
		}
		yield* git(root, ["add", "."]);
		yield* git(root, ["commit", "-m", "Release approved versions"]);
		if (order === "after the release") {
			yield* write(root, ".changeset/later.md", laterFix);
			yield* git(root, ["add", "."]);
			yield* git(root, ["commit", "-m", "Add a later fix"]);
		}
	});
}
