import { fileURLToPath } from "node:url";
import { FileSystem, Path } from "effect";
import { readInstalled } from "#installed.ts";
import { AGENTS_SKILLS, CLAUDE_SKILLS, MANIFEST } from "#layout.ts";
import { syncSkills } from "#syncSkills.ts";
import { select, writeFile } from "#test/fixture.ts";
import { skills } from "#test/skills.ts";

export const OWN_SKILL = "# The repository's own skill\n";
export const NEW_ALPHA = "---\nname: alpha\ndescription: Use alpha.\n---\n\n# Alpha of 1.3.0\n";

export function selected(...names: readonly string[]) {
	return skills.trait("selected", `the repository selects ${names.join(", ")}`, ({ repo }) => select(repo, names));
}

export function selects(selection: unknown) {
	return skills.trait("selected", `the repository's shivaedevSkills reads ${JSON.stringify(selection)}`, ({ repo }) => select(repo, selection));
}

export const selectsShipped = skills.trait("selected", "the repository selects two skills that this package really ships", function* (engine) {
	engine.installed = yield* readInstalled(fileURLToPath(new URL("../..", import.meta.url)));
	yield* select(engine.repo, ["story-testing", "pr-description"]);
});

export function ownSkill(folder: string) {
	return skills.trait("owned", `the repository keeps its own skill at ${folder}`, ({ repo }) => writeFile(repo, `${folder}/SKILL.md`, OWN_SKILL));
}

export const claudeFolderLinked = skills.trait("owned", "all of .claude/skills is a link to .agents/skills", function* ({ repo }) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(path.join(repo, path.dirname(CLAUDE_SKILLS)));
	yield* fs.symlink(`../${AGENTS_SKILLS}`, path.join(repo, CLAUDE_SKILLS));
});

export const synced = skills.trait("synced", "the repository has synced its selection", ({ installed, repo }) => syncSkills(repo, installed));

export function nowSelects(...names: readonly string[]) {
	return skills.trait("changed", `the repository now selects ${names.join(", ") || "nothing"}`, ({ repo }) => select(repo, names));
}

export const packageUpdated = skills.trait("changed", "the repository installs @shivaedev/skills 1.3.0, which has a new alpha", function* (engine) {
	const { root } = engine.installed;
	yield* writeFile(root, "package.json", '{ "name": "@shivaedev/skills", "version": "1.3.0" }\n');
	yield* writeFile(root, "skills/alpha/SKILL.md", NEW_ALPHA);
	engine.installed = yield* readInstalled(root);
});

export function writtenByHand(file: string) {
	return skills.trait("changed", `somebody writes ${file} by hand`, ({ repo }) => writeFile(repo, `${AGENTS_SKILLS}/${file}`, "# By hand\n"));
}

export function deletedByHand(file: string) {
	return skills.trait("changed", `somebody deletes ${file}`, function* ({ repo }) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		yield* fs.remove(path.join(repo, AGENTS_SKILLS, file), { recursive: true });
	});
}

export const manifestConflicted = skills.trait("changed", "a merge leaves conflict markers in the sync manifest", ({ repo }) =>
	writeFile(repo, MANIFEST, '{\n<<<<<<< HEAD\n\t"version": "1.2.0"\n=======\n\t"version": "1.1.0"\n>>>>>>> main\n}\n'),
);
