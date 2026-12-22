import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Layer, Schema } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { packArchive } from "#package-check/archive.ts";
import { workspaceArchives } from "#package-check/archives.ts";
import { checkConsumers } from "#package-check/consumers.ts";
import { writeJson } from "#package-check/io.ts";
import { decodeManifest } from "#package-check/model.ts";
import { localConsumerWorkspace } from "#package-check/test-support/localConsumerWorkspace.ts";

const decodeObservations = Schema.decodeUnknownEffect(
	Schema.fromJsonString(Schema.Array(Schema.Struct({ directories: Schema.Number, stage: Schema.String }))),
	{ onExcessProperty: "error" },
);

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
		yield* writeJson(join(root, "script/package-check/consumer-cases.json"), {
			probe: [{ entries: [], fixtures: ["scenario.ts.txt"], omitOptionalPeers: false, run: ["scenario.ts"] }],
		});
		yield* writeJson(join(root, "observations.json"), []);
		const writesAtCleanup: string[] = [];
		return { fileSystem: fs, root, temporary, writesAtCleanup };
	},
	layer: Layer.provideMerge(Compiler.layer, NodeServices.layer),
	name: "packed consumer lifetime",
	stages: ["workspace"],
	verbs: (engine) => ({
		check: Effect.fn("ConsumerStory.check")(function* () {
			const { root, temporary } = engine;
			return yield* checkConsumers(root, yield* workspaceArchives(root, root), temporary).pipe(
				Effect.provideService(FileSystem.FileSystem, engine.fileSystem),
				Effect.match({ onFailure: String, onSuccess: () => undefined }),
			);
		}),
		observations: Effect.fn("ConsumerStory.observations")(function* () {
			return yield* decodeObservations(yield* (yield* FileSystem.FileSystem).readFileString(join(engine.root, "observations.json")));
		}),
		remaining: () => Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readDirectory(engine.temporary)),
		writesAtCleanup: () => Effect.sync(() => engine.writesAtCleanup),
	}),
});

export const failingScenario = consumers.trait(
	"workspace",
	"each check records how many installs it sees, and the last one, the scenario, fails",
	function* ({ root, temporary }) {
		const fs = yield* FileSystem.FileSystem;
		for (const [stage, path] of [
			["consumer", "script/package-check/fixtures/probe/runtime-probe.ts.txt"],
			["bin", "packages/probe/cli.js"],
			["scenario", "script/package-check/fixtures/probe/scenario.ts.txt"],
		] as const) {
			const source = `import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const trace = ${JSON.stringify(join(root, "observations.json"))};
const observations = JSON.parse(readFileSync(trace, "utf8"));
observations.push({ stage: ${JSON.stringify(stage)}, directories: readdirSync(${JSON.stringify(temporary)}).length });
writeFileSync(trace, JSON.stringify(observations));
${stage === "scenario" ? 'throw new Error("scenario defect");' : 'console.log("bin passed");'}
`;
			yield* fs.writeFileString(join(root, path), stage === "bin" ? `#!/usr/bin/env node\n${source}` : source);
		}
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
