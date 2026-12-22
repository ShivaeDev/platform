import { dirname, join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { ConfigProvider, Effect, FileSystem, Layer } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { claudePluginFolder } from "#lib/test-support/claudePluginFolder.ts";
import { checkServer } from "#package-check/adapters/server.ts";
import { checkPackedArchive } from "#package-check/archive.ts";
import { prepareArchives, verifyArchives, workspaceArchives } from "#package-check/archives.ts";
import { blockedEntries, exportEntries, packedFiles } from "#package-check/exports.ts";
import { command } from "#package-check/io.ts";
import type { Manifest } from "#package-check/model.ts";

export type Files = Readonly<Record<string, string>>;

const writeAll = Effect.fn("PackageCheckStory.writeAll")(function* (folder: string, files: Files) {
	const fs = yield* FileSystem.FileSystem;
	for (const [path, source] of Object.entries(files)) {
		yield* fs.makeDirectory(dirname(join(folder, path)), { recursive: true });
		yield* fs.writeFileString(join(folder, path), source);
	}
});

function answer<A, R>(check: Effect.Effect<A, { readonly message: string }, R>) {
	return Effect.match(check, { onFailure: (error) => error.message.split("\n"), onSuccess: (): readonly string[] => [] });
}

function atCommit(sha: string) {
	return Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown({ "GITHUB_SHA": sha }));
}

export const archives = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "package-check-story-" });
		return { directory: join(root, "archives"), root };
	},
	layer: Layer.provideMerge(Compiler.layer, NodeServices.layer),
	name: "package check over packed archives",
	stages: ["workspace"],
	verbs: ({ directory, root }, story) => ({
		addsPackage: (name: string) =>
			writeAll(join(root, "packages", name), { "package.json": JSON.stringify({ name: `@example/${name}`, version: "1.0.0" }) }),
		changesArchive: (name: string) => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.writeFileString(join(directory, `${name}.tgz`), "changed")),
		checksArchive: Effect.fn("PackageCheckStory.checksArchive")(function* () {
			story.tell("the release job checks the packed archive");
			const [pkg] = yield* workspaceArchives(root, directory);
			return pkg === undefined ? ["the workspace has no package"] : yield* answer(checkPackedArchive(pkg));
		}),
		consumerEntries: Effect.fn("PackageCheckStory.consumerEntries")(function* () {
			return yield* Effect.forEach(yield* workspaceArchives(root, directory), (pkg) =>
				Effect.map(packedFiles(pkg), (packed) => ({
					blocked: blockedEntries(pkg.manifest, packed),
					exported: exportEntries(pkg.manifest, packed),
				})),
			);
		}),
		packages: () => Effect.map(workspaceArchives(root, directory), (packages) => packages.map(({ manifest }) => manifest.name)),
		packs: (sha: string) => {
			story.tell(`the archives job packs the workspace of commit ${sha}`);
			return workspaceArchives(root, directory).pipe(
				Effect.flatMap((packages) => prepareArchives(packages, directory)),
				atCommit(sha),
			);
		},
		server: Effect.fn("PackageCheckStory.server")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const unpacked = yield* fs.makeTempDirectoryScoped({ prefix: "packed-server-story-" });
			yield* command(unpacked, "tar", ["-xzf", join(directory, "board.tgz")]);
			return yield* answer(checkServer(unpacked, process.execPath, ["package/server.js"], { "/client.js": "data-client-root" }));
		}),
		verifies: (sha: string) => {
			story.tell(`a job of commit ${sha} takes the shared archives`);
			return workspaceArchives(root, directory).pipe(
				Effect.flatMap((packages) => verifyArchives(packages, directory)),
				atCommit(sha),
				answer,
			);
		},
	}),
});

export function workspaceHas(name: string, manifest: Manifest, files: Files = {}) {
	return archives.trait("workspace", `the workspace has ${manifest.name} ${manifest.version} in packages/${name}`, function* ({ root }) {
		yield* writeAll(join(root, "packages", name), { ...files, "package.json": JSON.stringify({ ...manifest, type: "module" }) });
	});
}

export const claudePlugin = archives.trait("workspace", "packages/plugin is a Claude Code plugin", ({ root }) => {
	claudePluginFolder(join(root, "packages/plugin"));
});

// The archive is made by tar, because pnpm would not pack some of the faults.
export function archiveHolds(manifest: Manifest, files: Files) {
	return archives.trait(
		"workspace",
		`the packed archive of ${manifest.name} holds ${Object.keys(files).join(", ")}`,
		function* ({ directory, root }) {
			const folder = join(root, "unpacked");
			yield* writeAll(join(folder, "package"), { ...files, "package.json": JSON.stringify({ ...manifest, type: "module" }) });
			yield* writeAll(join(root, "packages/board"), {
				"package.json": JSON.stringify({ name: manifest.name, version: manifest.version }),
				"tsconfig.json": JSON.stringify({ extends: join(process.cwd(), "tsconfig.base.json"), include: ["src"] }),
			});
			const fs = yield* FileSystem.FileSystem;
			yield* fs.symlink(join(process.cwd(), "node_modules"), join(root, "packages/board/node_modules"));
			yield* fs.makeDirectory(directory);
			yield* command(folder, "tar", ["-czf", join(directory, "board.tgz"), "package"]);
		},
	);
}
