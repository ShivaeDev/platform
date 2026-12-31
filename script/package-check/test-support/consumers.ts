import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Layer } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { packArchive } from "#package-check/archive.ts";
import { workspaceArchives } from "#package-check/archives.ts";
import { checkConsumers, writeConsumers } from "#package-check/consumers.ts";
import { writeJson } from "#package-check/io.ts";
import { decodeManifest } from "#package-check/model.ts";
import { localConsumerWorkspace } from "#package-check/test-support/localConsumerWorkspace.ts";

export const consumers = storyKit({
	after: {
		workspace: ({ root }) =>
			Effect.gen(function* () {
				for (const pkg of yield* workspaceArchives(root, root)) {
					yield* packArchive(pkg);
				}
			}),
	},
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "consumer-story-" });
		const temporary = join(root, "consumers");
		for (const path of ["packages/probe", "script/package-check/fixtures/probe", "consumers"]) {
			yield* fs.makeDirectory(join(root, path), { recursive: true });
		}
		yield* localConsumerWorkspace(root);
		yield* writeJson(join(root, "packages/probe/package.json"), {
			bin: { "packed-probe": "./cli.js" },
			name: "@shivaedev/probe",
			type: "module",
			version: "1.0.0",
		});
		yield* writeJson(join(root, "script/package-check/bin-cases.json"), {
			"packed-probe": { args: [], expectedFiles: {}, files: {}, output: "bin passed" },
		});
		yield* writeJson(join(root, "script/package-check/consumer-cases.json"), {});
		return { root, temporary };
	},
	layer: Layer.provideMerge(Compiler.layer, NodeServices.layer),
	name: "packed consumer lifetime",
	stages: ["workspace"],
	verbs: (engine) => ({
		check: Effect.fn("ConsumerStory.check")(function* () {
			const { root, temporary } = engine;
			const packages = yield* workspaceArchives(root, root);
			return yield* writeConsumers(root, packages, temporary).pipe(
				Effect.flatMap((written) => checkConsumers(root, written)),
				Effect.scoped,
				Effect.match({ onFailure: String, onSuccess: () => undefined }),
			);
		}),
		remaining: () => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readDirectory(engine.temporary)),
	}),
});

export const failingScenario = consumers.trait("workspace", "the last check of the minimal consumer fails", function* ({ root }) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.writeFileString(join(root, "packages/probe/cli.js"), '#!/usr/bin/env node\nconsole.log("bin passed");\n');
	yield* writeJson(join(root, "script/package-check/consumer-cases.json"), {
		probe: [{ entries: [], fixtures: ["scenario.ts.txt"], run: ["scenario.ts"] }],
	});
	yield* fs.writeFileString(join(root, "script/package-check/fixtures/probe/scenario.ts.txt"), 'throw new Error("scenario defect");\n');
});

export const missingDependency = consumers.trait("workspace", "the package depends on a version that nobody published", function* ({ root }) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(root, "packages/probe/package.json");
	const manifest = decodeManifest(yield* fs.readFileString(path));
	yield* writeJson(path, { ...manifest, dependencies: { "@shivaedev/never-published": "1.0.0" } });
});

export const packingGitConsumer = consumers.trait(
	"workspace",
	"the consumer's commit makes Git want to pack in the background",
	function* ({ root }) {
		const fs = yield* FileSystem.FileSystem;
		const source = yield* fs.readFileString(join(process.cwd(), "script/package-check/test-support/gitConsumerBin.ts.txt"));
		yield* fs.writeFileString(join(root, "packages/probe/cli.js"), source);
	},
);

// The names sit in an object type argument of an import type, where the compiler reports none of them.
export const undeclaredNames = consumers.trait(
	"workspace",
	"the package's declarations use globalThis, and name a type, a value and an imported type that nothing declares",
	function* ({ root }) {
		const fs = yield* FileSystem.FileSystem;
		const folder = join(root, "packages/probe");
		const manifest = decodeManifest(yield* fs.readFileString(join(folder, "package.json")));
		yield* writeJson(join(folder, "package.json"), {
			...manifest,
			exports: { "./*.ts": { default: "./*.js", types: "./*.d.ts" } },
		});
		yield* fs.writeFileString(join(folder, "service.js"), "export {};\n");
		yield* fs.writeFileString(join(folder, "service.d.ts"), "export interface Service<Shape> {\n\treadonly shape: Shape;\n}\n");
		yield* fs.writeFileString(join(folder, "client.js"), "export const client = {};\n");
		yield* fs.writeFileString(
			join(folder, "client.d.ts"),
			'export declare const client: import("./service.js").Service<{\n\treadonly decode: (schema: TSchema_1) => void;\n\treadonly global: typeof globalThis;\n\treadonly limit: typeof defaultLimit;\n\treadonly page: import("./service.js").Page;\n}>;\n',
		);
	},
);
