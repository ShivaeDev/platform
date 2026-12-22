import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { ReleaseError } from "#error.ts";
import { git } from "#git.ts";
import { historyBase } from "#historyBase.ts";
import type { ReleasePlan, Source } from "#model.ts";
import { parseChangeset } from "#parser.ts";

const uncoveredChangesets = Effect.fn("Releases.uncoveredChangesets")(function* (root: string, pending: readonly Source[], reference?: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(root, ".changeset/release-base");
	if (!(yield* fs.exists(path))) {
		return pending;
	}
	const base = (yield* fs.readFileString(path)).trim();
	const current = yield* historyBase(root, reference);
	if ((yield* git(root, ["merge-base", base, current])).trim() !== base) {
		return yield* new ReleaseError({ message: "The recorded release base must be an ancestor of the checked main revision." });
	}
	const original = new Set((yield* git(root, ["ls-tree", "-r", "--name-only", base, "--", ".changeset"])).trim().split("\n"));
	const main = new Set((yield* git(root, ["ls-tree", "-r", "--name-only", current, "--", ".changeset"])).trim().split("\n"));
	const later = yield* addedAfterMain(root, current);
	return yield* Effect.filter(
		pending,
		Effect.fn("Releases.uncoveredChangeset")(function* (source) {
			const file = `.changeset/${source.name}`;
			if (original.has(file)) {
				return true;
			}
			if (main.has(file)) {
				return (yield* git(root, ["show", `${current}:${file}`])) !== source.text;
			}
			return !later.has(file) || (yield* git(root, ["show", `HEAD:${file}`])) !== source.text;
		}),
	);
});

// A push or merge group can carry a release next to other merged work. Changesets that such work adds
// on the mainline after the checked main revision are later inputs; ones a release commit adds are not.
const addedAfterMain = Effect.fn("Releases.addedAfterMain")(function* (root: string, current: string) {
	const range = `${current}..HEAD`;
	const releases = new Set((yield* git(root, ["log", "--first-parent", "--format=%H", range, "--", ".changeset/release-base"])).trim().split("\n"));
	const added = new Set<string>();
	for (const commit of (yield* git(root, ["rev-list", "--first-parent", range])).trim().split("\n")) {
		if (commit === "" || releases.has(commit)) {
			continue;
		}
		const files = yield* git(root, ["diff", "--name-only", "--diff-filter=A", `${commit}^1`, commit, "--", ".changeset"]);
		for (const file of files.trim().split("\n")) {
			added.add(file);
		}
	}
	return added;
});

export const checkReleaseCoverage = Effect.fn("Releases.checkReleaseCoverage")(function* (
	root: string,
	plan: ReleasePlan,
	pending: readonly Source[],
	reference?: string,
) {
	if (plan.releases.length === 0 || pending.length === 0) {
		return;
	}
	const uncovered = yield* uncoveredChangesets(root, pending, reference);
	if (uncovered.length === 0) {
		// A changeset main gained after the recorded base stays pending, but the release publishes main's code, so
		// a package it names would ship that change without its note.
		const released = new Set(plan.releases.map((release) => release.name));
		const shipped = yield* Effect.filter(pending, (source) =>
			Effect.map(Effect.fromResult(parseChangeset(source)), (changeset) => Object.keys(changeset.packages).some((name) => released.has(name))),
		);
		if (shipped.length === 0) {
			return;
		}
		return yield* new ReleaseError({
			message: `Release ships packages named by changesets it leaves pending: ${shipped.map((source) => source.name).join(", ")}.\nLet the release PR regenerate before merging or publishing.`,
		});
	}
	const commits = (yield* git(root, [
		"log",
		"--format=%h %s",
		"--diff-filter=A",
		"HEAD",
		"--",
		...uncovered.map((source) => `.changeset/${source.name}`),
	])).trim();
	return yield* new ReleaseError({
		message: `Release leaves pending changesets outside its notes: ${uncovered.map((source) => source.name).join(", ")}.${commits === "" ? "" : `\nCommits:\n${commits}`}\nLet the release PR regenerate before merging or publishing.`,
	});
});
