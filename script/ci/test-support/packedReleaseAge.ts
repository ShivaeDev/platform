import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { DateTime, Effect, FileSystem, Layer } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { releaseAgeRegistry } from "#ci/test-support/releaseAgeRegistry.ts";
import { packArchive } from "#package-check/archive.ts";
import { checkConsumer } from "#package-check/consumer.ts";
import { command, writeJson } from "#package-check/io.ts";
import { decodeVersions, type Package } from "#package-check/model.ts";
import { localConsumerWorkspace } from "#package-check/test-support/localConsumerWorkspace.ts";

export const packedReleaseAge = storyKit({
	clock: Effect.runSync(DateTime.now),
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "packed-release-age-" });
		const consumer = join(root, "consumer");
		const pkg: Package = {
			directory: join(root, "packages/probe"),
			manifest: { dependencies: { "release-age-parent": "^1.0.0" }, name: "packed-age-probe", version: "1.0.0" },
			tarball: join(root, "probe.tgz"),
		};
		for (const path of [consumer, pkg.directory, join(root, "script/package-check")]) {
			yield* fs.makeDirectory(path, { recursive: true });
		}
		yield* writeJson(join(pkg.directory, "package.json"), { ...pkg.manifest, type: "module" });
		yield* fs.writeFileString(join(pkg.directory, "index.js"), 'export { default } from "release-age-parent";\n');
		yield* localConsumerWorkspace(root);
		const registry = yield* releaseAgeRegistry(root);
		const workspace = join(root, "pnpm-workspace.yaml");
		const effect = yield* fs.realPath(join(process.cwd(), "node_modules/effect"));
		yield* fs.writeFileString(
			workspace,
			`${(yield* fs.readFileString(workspace)).replace("offline: true", "offline: false").replace('effect: "catalog:"', `effect: "file:${effect}"`)}registry: ${registry}\nminimumReleaseAge: 10080\nminimumReleaseAgeStrict: true\n`,
		);
		yield* packArchive(pkg);
		const catalog = decodeVersions(yield* command(root, "pnpm", ["config", "get", "catalog", "--json"]));
		return { catalog, consumer, pkg, root };
	},
	layer: Layer.provideMerge(Compiler.layer, NodeServices.layer),
	name: "packed release age",
	stages: [],
	verbs: ({ catalog, consumer, pkg, root }, story) => ({
		checks: () => {
			story.tell("the release job checks the packed package in a consumer that installs it");
			return checkConsumer(root, pkg, [pkg], catalog, consumer, join(root, "store"));
		},
		installed: () =>
			Effect.map(
				command(consumer, "node", [
					"--input-type=module",
					"--eval",
					'import versions from "packed-age-probe"; console.log(JSON.stringify(versions));',
				]),
				decodeVersions,
			),
	}),
});
