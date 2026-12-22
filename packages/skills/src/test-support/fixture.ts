import { Effect, FileSystem, Path } from "effect";
import { type Installed, readInstalled } from "#installed.ts";
import { SELECTION_FIELD } from "#layout.ts";

export const ALPHA = "---\nname: alpha\ndescription: Use alpha.\n---\n\n# Alpha\n";
export const ALPHA_NOTES = "Alpha's reference notes.\n";
export const BETA = "---\nname: beta\ndescription: Use beta.\n---\n\n# Beta\n";
export const GAMMA = "---\nname: gamma\ndescription: Use gamma.\n---\n\n# Gamma\n";

export interface Fixture {
	installed: Installed;
	readonly repo: string;
}

export const writeFile = Effect.fn("SkillsFixture.writeFile")(function* (root: string, file: string, content: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(path.dirname(path.join(root, file)), { recursive: true });
	yield* fs.writeFileString(path.join(root, file), content);
});

export function select(repo: string, selection: unknown) {
	return writeFile(repo, "package.json", `${JSON.stringify({ name: "consumer", [SELECTION_FIELD]: selection }, null, "\t")}\n`);
}

export const makeFixture = Effect.fn("SkillsFixture.makeFixture")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "skills-package-" });
	yield* writeFile(root, "package.json", '{ "name": "@shivaedev/skills", "version": "1.2.0" }\n');
	yield* writeFile(root, "skills/alpha/SKILL.md", ALPHA);
	yield* writeFile(root, "skills/alpha/references/notes.md", ALPHA_NOTES);
	yield* writeFile(root, "skills/beta/SKILL.md", BETA);
	yield* writeFile(root, "skills/gamma/SKILL.md", GAMMA);
	const repo = yield* fs.makeTempDirectoryScoped({ prefix: "skills-consumer-" });
	yield* writeFile(repo, "package.json", '{ "name": "consumer" }\n');
	const fixture: Fixture = { installed: yield* readInstalled(root), repo };
	return fixture;
});
