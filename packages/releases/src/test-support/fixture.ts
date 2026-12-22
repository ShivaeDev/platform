import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

export const CORE = "@test/core";
export const HISTORY = "# Changelog\n\n## 0.2.3 - 2026-01-01\n\n### Fixed\n\n- Released history.\n";
export const RELEASED_HISTORY = HISTORY.slice("# Changelog\n\n".length);
export const FEATURE_NOTE = "### Added\n\n- A new feature.\n";

const LIBRARY = { exports: { "./*.ts": "./src/*.ts", "./package.json": "./package.json" }, files: ["dist", "CHANGELOG.md"] };
const MANIFESTS = [
	{ ...LIBRARY, name: CORE, version: "0.2.3" },
	{ ...LIBRARY, dependencies: { [CORE]: "workspace:*" }, name: "@test/api", version: "0.5.0" },
	{ ...LIBRARY, name: "@test/optional", optionalDependencies: { "@test/peer": "workspace:1.0.0" }, version: "1.0.0" },
	{ ...LIBRARY, name: "@test/peer", peerDependencies: { "@test/api": "^0.5.0" }, version: "1.0.0" },
	{ dependencies: { [CORE]: "workspace:*" }, files: ["dist"], name: "@test/private", private: true, version: "1.0.0" },
	{ devDependencies: { [CORE]: "workspace:*" }, name: "@test/dev", version: "1.0.0" },
];

export function changeset(packages: Readonly<Record<string, string>>, body = FEATURE_NOTE): string {
	return `---\n${Object.entries(packages)
		.map(([name, bump]) => `${JSON.stringify(name)}: ${bump}`)
		.join("\n")}\n---\n\n${body}`;
}

export function manifestText(manifest: Readonly<Record<string, unknown>>): string {
	return `${JSON.stringify(manifest, null, "\t")}\n`;
}

export const write = Effect.fn("ReleasesFixture.write")(function* (root: string, file: string, text: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(path.dirname(path.join(root, file)), { recursive: true });
	yield* fs.writeFileString(path.join(root, file), text);
});

export const git = Effect.fn("ReleasesFixture.git")(function* (root: string, args: readonly string[]) {
	const result = yield* isolatedGit(root, args);
	return result.exitCode === 0 ? result.stdout.trim() : yield* Effect.die(new Error(`git ${args.join(" ")}: ${result.stderr}`));
});

export const commit = Effect.fn("ReleasesFixture.commit")(function* (root: string, message: string) {
	yield* git(root, ["add", "."]);
	yield* git(root, ["commit", "--allow-empty", "-m", message]);
});

export const makeFixture = Effect.fn("ReleasesFixture.makeFixture")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "releases-story-" });
	for (const manifest of MANIFESTS) {
		const directory = `packages/${manifest.name.slice("@test/".length)}`;
		yield* write(root, `${directory}/package.json`, manifestText(manifest));
		yield* write(root, `${directory}/CHANGELOG.md`, HISTORY);
	}
	yield* write(root, "package.json", '{"private":true,"type":"module"}\n');
	yield* write(root, ".gitignore", "node_modules\n");
	// Config modules and hooks import effect by its bare name, as they do in a real repository.
	yield* fs.symlink(fileURLToPath(new URL("../../node_modules", import.meta.url)), `${root}/node_modules`);
	yield* git(root, ["init", "-b", "main"]);
	yield* fs.writeFileString(`${root}/.git/config`, "[user]\n\tname = Release Stories\n\temail = stories@example.test\n", { flag: "a" });
	yield* commit(root, "Initial workspace");
	yield* git(root, ["switch", "-c", "feature"]);
	return { root };
}, Effect.orDie);
