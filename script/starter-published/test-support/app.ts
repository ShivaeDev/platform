import { dirname, join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { command, writeJson } from "#package-check/io.ts";
import { packFixture } from "#package-check/test-support/fixtureRegistry.ts";
import { checkDocumentation, readDocumentation } from "#starter-published/documentation.ts";
import { runStarter } from "#starter-published/run.ts";
import { contractFiles, contractManifest } from "#starter-published/test-support/contractPackage.ts";
import { checkUpgraded, crossesRegistryConsolidation } from "#starter-published/upgrade.ts";

const versions = { "@shivaedev/contract": "0.1.0" };

function answer<A, R>(check: Effect.Effect<A, { readonly message: string }, R>) {
	return Effect.match(check, { onFailure: (error) => error.message, onSuccess: () => "passed" });
}

export const app = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "published-starter-story-" });
		for (const path of ["docs/framework/quickstart.md", "examples/starter/README.md", "packages/contract/README.md"]) {
			yield* fs.makeDirectory(dirname(join(root, path)), { recursive: true });
			yield* fs.writeFileString(join(root, path), "");
		}
		yield* packFixture(join(root, "contract"), contractManifest, join(root, "contract.tgz"), contractFiles);
		const directory = join(root, "app");
		yield* fs.makeDirectory(directory);
		yield* writeJson(join(directory, "package.json"), {
			dependencies: { "@shivaedev/contract": "file:../contract.tgz" },
			private: true,
			scripts: { build: "node build.js", ready: "node ready.js" },
			type: "module",
		});
		yield* fs.writeFileString(join(directory, "pnpm-workspace.yaml"), "packages: []\n");
		yield* command(directory, "pnpm", ["install"]);
		yield* fs.makeDirectory(join(directory, "node_modules/.bin"), { recursive: true });
		yield* fs.symlink(join(process.cwd(), "node_modules/vitest/vitest.mjs"), join(directory, "node_modules/.bin/vitest"));
		return { database: "postgres://localhost/starter-story", directory, root };
	},
	layer: NodeServices.layer,
	name: "published starter check",
	stages: ["source"],
	verbs: ({ database, directory, root }, story) => ({
		checksDocumentation: () => {
			story.tell("the packed starter job checks every import that the documentation shows");
			return readDocumentation(root, versions).pipe(
				Effect.flatMap((entries) => checkDocumentation(directory, entries, versions)),
				answer,
			);
		},
		checksRestored: () => answer(crossesRegistryConsolidation(directory)),
		checksUpgraded: () => answer(checkUpgraded(directory, root, database)),
		database,
		directory,
		reads: (path: string) => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readFileString(join(directory, path))),
		runsReady: () => {
			story.tell("the packed starter job runs the generated app's ready script");
			return answer(runStarter(directory, database));
		},
	}),
});

const writes = Effect.fn("StarterStory.writes")(function* (folder: string, files: Readonly<Record<string, string>>) {
	const fs = yield* FileSystem.FileSystem;
	for (const [path, source] of Object.entries(files)) {
		yield* fs.makeDirectory(dirname(join(folder, path)), { recursive: true });
		yield* fs.writeFileString(join(folder, path), source);
	}
});

export function appHas(line: string, files: Readonly<Record<string, string>>) {
	return app.trait("source", line, ({ directory }) => writes(directory, files));
}

export function documented(files: Readonly<Record<string, readonly string[]>>) {
	return app.trait("source", `${Object.keys(files).join(" and ")} show imports of the published packages`, ({ root }) =>
		writes(root, Object.fromEntries(Object.entries(files).map(([path, lines]) => [path, lines.join("\n")]))),
	);
}
