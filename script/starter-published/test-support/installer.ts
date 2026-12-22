import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { isolatedGitCommand } from "@shivaedev/test-story/server/isolatedGit.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { command, writeJson } from "#package-check/io.ts";
import { packFixture } from "#package-check/test-support/fixtureRegistry.ts";
import { packedInstaller } from "#starter-published/packedInstaller.ts";

function git(cwd: string, args: readonly string[], handed: Readonly<Record<string, string>> = {}) {
	const [executable, ...rest] = isolatedGitCommand(["git", ...args], handed);
	return command(cwd, executable, rest);
}

export const installer = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "packed-installer-story-" });
		const archives = join(root, "archives");
		const app = join(root, "app");
		for (const directory of [archives, app, join(root, "global-hooks")]) {
			yield* fs.makeDirectory(directory);
		}
		yield* packFixture(join(root, "source"), { name: "@fixture/packed", version: "1.0.0" }, join(archives, "packed.tgz"));
		yield* writeJson(join(app, "package.json"), {
			dependencies: { "@fixture/packed": "1.0.0" },
			private: true,
			scripts: { setup: "pnpm install" },
		});
		yield* fs.writeFileString(
			join(app, "pnpm-workspace.yaml"),
			'packages: []\n\noverrides:\n  "@fixture/packed": "file:../archives/old.tgz"\n  effect: 4.0.4\n\ncatalog:\n  "@fixture/packed": 0.9.0\n',
		);
		yield* fs.writeFileString(join(app, ".gitignore"), "node_modules/\n");
		yield* git(app, ["init", "-b", "main"]);
		yield* git(app, ["config", "user.name", "Installer Story"]);
		yield* git(app, ["config", "user.email", "installer@example.test"]);
		yield* fs.writeFileString(join(app, ".git/hooks/pre-commit"), "#!/bin/sh\ntouch .git/local-hook-ran\n");
		yield* fs.chmod(join(app, ".git/hooks/pre-commit"), 0o755);
		yield* fs.writeFileString(
			join(root, "global-hooks/pre-commit"),
			'#!/bin/sh\nif git grep --cached -I -F "$(dirname "$(pwd)")"; then\n  echo "Commit contains an absolute temporary path" >&2\n  exit 1\nfi\n',
		);
		yield* fs.chmod(join(root, "global-hooks/pre-commit"), 0o755);
		const global = join(root, "gitconfig");
		yield* fs.writeFileString(global, `[core]\n\thooksPath = ${JSON.stringify(join(root, "global-hooks"))}\n`);
		const path = yield* packedInstaller(process.cwd(), root, { "@fixture/packed": join(archives, "packed.tgz") });
		return { app, global, path, root };
	},
	layer: NodeServices.layer,
	name: "packed app installer",
	stages: [],
	verbs: ({ app, global, path, root }, story) => {
		const pnpm = Effect.fn("InstallerStory.pnpm")(function* (...args: readonly string[]) {
			story.tell(`the app runs pnpm ${args.join(" ")} with the packed packages`);
			const [executable, ...rest] = isolatedGitCommand(["pnpm", ...args], { "GIT_CONFIG_GLOBAL": global, "PATH": path });
			yield* command(app, executable, rest);
		});
		return {
			commits: Effect.fn("InstallerStory.commits")(function* () {
				story.tell(`the app makes its first commit, which the global guard stops if it names ${root}`);
				yield* git(app, ["add", "."]);
				yield* git(app, ["commit", "-m", "Initial app"], { "GIT_CONFIG_GLOBAL": global });
			}),
			committed: (file: string) => git(app, ["show", `HEAD:${file}`]),
			installs: () => pnpm("install"),
			localHookRan: () => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.exists(join(app, ".git/local-hook-ran"))),
			runsSetup: () => pnpm("run", "setup"),
		};
	},
});
