import { Console, Effect, FileSystem, Option, Path } from "effect";
import { hashSkill } from "#hashSkill.ts";
import type { Installed } from "#installed.ts";
import { AGENTS_SKILLS, BIN, CLAUDE_SKILLS, MANIFEST, PACKAGE, SELECTION_FIELD, skillPaths } from "#layout.ts";
import { readManifest, writeManifest } from "#manifest.ts";
import { readSelection } from "#readSelection.ts";
import { SkillsError } from "#SkillsError.ts";

const makeSkillFolders = Effect.fn("Skills.makeSkillFolders")(function* (repo: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folders = [path.join(repo, AGENTS_SKILLS), path.join(repo, CLAUDE_SKILLS)];
	yield* Effect.forEach(folders, (folder) => fs.makeDirectory(folder, { recursive: true }));
	const [copies, links] = yield* Effect.forEach(folders, (folder) => fs.realPath(folder));
	if (copies === links) {
		return yield* new SkillsError({
			message: `${AGENTS_SKILLS} and ${CLAUDE_SKILLS} resolve to the same directory. Use separate directories, then sync again.`,
		});
	}
});

const refuseUnlisted = Effect.fn("Skills.refuseUnlisted")(function* (repo: string, names: readonly string[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const taken: string[] = [];
	for (const name of names) {
		const { copy, link } = yield* skillPaths(repo, name);
		for (const file of [copy, link]) {
			if (yield* fs.exists(file)) {
				taken.push(path.relative(repo, file));
			}
		}
	}
	if (taken.length > 0) {
		return yield* new SkillsError({
			message: `${BIN} sync would overwrite what ${MANIFEST} does not list:\n${taken.map((file) => `- ${file}`).join("\n")}\nRename or remove these, or drop the skill from "${SELECTION_FIELD}", then sync again.`,
		});
	}
});

const removeSkill = Effect.fn("Skills.removeSkill")(function* (repo: string, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const { copy, link } = yield* skillPaths(repo, name);
	yield* fs.remove(copy, { force: true, recursive: true });
	yield* fs.remove(link, { force: true, recursive: true });
});

const copySkill = Effect.fn("Skills.copySkill")(function* (repo: string, installed: Installed, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { copy, link, linkTarget } = yield* skillPaths(repo, name);
	yield* removeSkill(repo, name);
	yield* fs.copy(path.join(installed.root, "skills", name), copy);
	yield* fs.symlink(linkTarget, link);
});

export const syncSkills = Effect.fn("Skills.syncSkills")(function* (repo: string, installed: Installed) {
	const selection = yield* readSelection(repo);
	const unknown = selection.filter((name) => !installed.skills.includes(name));
	if (unknown.length > 0) {
		return yield* new SkillsError({
			message: `${PACKAGE} ${installed.version} has no skill named ${unknown.join(", ")}. It ships: ${installed.skills.join(", ")}.`,
		});
	}
	yield* makeSkillFolders(repo);
	const listed = Option.match(yield* readManifest(repo), { onNone: (): readonly string[] => [], onSome: (manifest) => Object.keys(manifest.skills) });
	yield* refuseUnlisted(
		repo,
		selection.filter((name) => !listed.includes(name)),
	);
	const deselected = listed.filter((name) => !selection.includes(name));
	yield* Effect.forEach(deselected, (name) => removeSkill(repo, name));
	const path = yield* Path.Path;
	const hashes = yield* Effect.forEach(selection, (name) =>
		Effect.map(hashSkill(path.join(installed.root, "skills", name)), (hash) => [name, hash] as const),
	);
	// Listed before they are copied, so a sync that stopped halfway can run again over its own copies.
	yield* writeManifest(repo, { skills: Object.fromEntries(hashes), version: installed.version });
	yield* Effect.forEach(selection, (name) => copySkill(repo, installed, name));
	yield* Console.log(`Synced ${selection.length === 0 ? "no skills" : selection.join(", ")} from ${PACKAGE} ${installed.version}.`);
	if (deselected.length > 0) {
		yield* Console.log(`Removed ${deselected.join(", ")}.`);
	}
});
