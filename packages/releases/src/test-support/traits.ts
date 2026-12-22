import { Effect, FileSystem } from "effect";
import { applyRelease } from "#applyRelease.ts";
import { asks, type Edit } from "#test/edits.ts";
import { CORE, commit, git, HISTORY, manifestText, write } from "#test/fixture.ts";
import { manifestOf, manifests } from "#test/manifests.ts";
import { workspace } from "#test/workspace.ts";

type Bumps = Readonly<Record<string, string>>;

function edit(stage: "changed" | "pending" | "workspace", change: Edit) {
	return workspace.trait(stage, change.description, function* ({ root }) {
		const fs = yield* FileSystem.FileSystem;
		const file = `${root}/${change.file}`;
		yield* write(root, change.file, change.change((yield* fs.exists(file)) ? yield* fs.readFileString(file) : undefined));
	});
}

export function changed(change: Edit) {
	return edit("changed", change);
}

export function starting(change: Edit) {
	return edit("workspace", change);
}

export function changeset(name: string, packages: Bumps, body?: string) {
	return edit("pending", asks(name, packages, body));
}

export const pending = changeset("feature", { [CORE]: "minor" });

export const onMain = workspace.trait("main", "the work so far is merged into main, the base the check compares against", function* ({ root }) {
	yield* commit(root, "Work on main");
	yield* git(root, ["branch", "-f", "main", "HEAD"]);
});

export const unrelatedOriginMain = workspace.trait(
	"main",
	"origin/main has no common ancestor with HEAD while local main shares its history",
	function* ({ root }) {
		const head = yield* git(root, ["commit-tree", "HEAD^{tree}", "-m", "Unrelated main history"]);
		yield* git(root, ["update-ref", "refs/remotes/origin/main", head]);
	},
);

export const mergingReleaseFromMain = workspace.trait(
	"main",
	`after the branch committed its own work, main released ${CORE} 0.2.4, and the branch is merging main without committing yet`,
	function* ({ root }) {
		yield* write(root, "feature-work.md", "Feature branch work.\n");
		yield* commit(root, "Feature work");
		yield* git(root, ["switch", "main"]);
		const { text } = yield* manifestOf(root, CORE);
		yield* write(root, "packages/core/package.json", text.replace("0.2.3", "0.2.4"));
		yield* write(
			root,
			"packages/core/CHANGELOG.md",
			HISTORY.replace("# Changelog\n", "# Changelog\n\n## 0.2.4 - 2026-10-18\n\n### Fixed\n\n- Released on main.\n"),
		);
		yield* commit(root, "Release on main");
		yield* git(root, ["switch", "feature"]);
		yield* git(root, ["merge", "--no-commit", "main"]);
	},
);

export const applied = workspace.trait("changed", "releases apply has applied the pending changesets on the branch", ({ root }) =>
	Effect.asVoid(applyRelease(root)),
);

export function deleted(file: string) {
	return workspace.trait("changed", `${file} is deleted`, function* ({ root }) {
		yield* (yield* FileSystem.FileSystem).remove(`${root}/${file}`);
	});
}

export function renamed(from: string, to: string) {
	return workspace.trait("changed", `${from} is renamed to ${to} in its manifest and in every manifest that names it`, function* ({ root }) {
		for (const { directory, text } of yield* manifests(root)) {
			yield* write(root, `${directory}/package.json`, text.replaceAll(JSON.stringify(from), JSON.stringify(to)));
		}
	});
}

export function moved(name: string, directory: string) {
	return workspace.trait("changed", `${name}'s folder moves to ${directory}, with its CHANGELOG.md`, function* ({ root }) {
		yield* (yield* FileSystem.FileSystem).rename(`${root}/${(yield* manifestOf(root, name)).directory}`, `${root}/${directory}`);
	});
}

export function newPackage(name: string) {
	const directory = `packages/${name.slice("@test/".length)}`;
	return workspace.trait("changed", `a new package ${name} appears in ${directory} at the 0.0.0 placeholder, without a changelog`, ({ root }) =>
		write(root, `${directory}/package.json`, manifestText({ name, version: "0.0.0" })),
	);
}
