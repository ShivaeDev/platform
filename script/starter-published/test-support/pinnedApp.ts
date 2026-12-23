import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { ConfigProvider, Effect, FileSystem } from "effect";
import { packTemplate } from "@shivaedev/create-app/packTemplate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { writeJson } from "#package-check/io.ts";
import { fixtureRegistry, packFixture } from "#package-check/test-support/fixtureRegistry.ts";
import { generateStarter } from "#starter-published/generate.ts";
import { runStarter } from "#starter-published/run.ts";

const CHANGED = "@fixture/local-postgres";
const UNCHANGED = "@fixture/unchanged";
const CREATE_APP = "@shivaedev/create-app";
const NODE_MODULES = join(process.cwd(), "node_modules");

const CLI = `#!/usr/bin/env -S node --conditions=@shivaedev/source
import { createApp } from ${JSON.stringify(join(process.cwd(), "packages/create-app/src/createApp.ts"))};
import { NodeRuntime, NodeServices, NodeCrypto } from ${JSON.stringify(join(NODE_MODULES, "@effect/platform-node/dist/index.js"))};
import { Effect } from ${JSON.stringify(join(NODE_MODULES, "effect/dist/index.js"))};
NodeRuntime.runMain(createApp(process.argv[2], new URL("./template.json", import.meta.url).pathname, { git: false, minimal: false, version: "1.0.0" }).pipe(Effect.provide([NodeServices.layer, NodeCrypto.layerSecureRandom])));
`;

function adapter(parameters: string) {
	return { "index.d.ts": `export declare function assertLocalDatabase(${parameters}): void;\n` };
}

const NPM = adapter("value: string, names: readonly string[]");
const PULL_REQUEST = adapter("value: string, names: readonly string[], ports?: readonly string[]");

const writeStarter = Effect.fn("PinnedApp.writeStarter")(function* (starter: string, registry: string) {
	const fs = yield* FileSystem.FileSystem;
	const pins = { [CHANGED]: "1.0.0", [UNCHANGED]: "1.0.0" };
	yield* fs.makeDirectory(starter, { recursive: true });
	yield* writeJson(join(starter, "published-versions.json"), pins);
	yield* writeJson(join(starter, "package.json"), {
		dependencies: { [CHANGED]: "catalog:", [UNCHANGED]: "catalog:" },
		devDependencies: {},
		engines: {},
		imports: {},
		name: "fixture",
		packageManager: "pnpm@12.17.0",
		private: true,
		scripts: { format: "node -e ''", ready: `${join(NODE_MODULES, ".bin/tsc")} --noEmit`, setup: "pnpm install" },
		type: "module",
		version: "0.0.0",
	});
	yield* writeJson(join(starter, "tsconfig.json"), { compilerOptions: { strict: true, types: [] }, include: ["tooling.ts"] });
	yield* fs.writeFileString(
		join(starter, "tooling.ts"),
		`import { assertLocalDatabase } from "${CHANGED}";\nassertLocalDatabase("postgres://localhost/test", ["test"], ["5432"]);\n`,
	);
	yield* fs.writeFileString(
		join(starter, "pnpm-workspace.copy.yaml"),
		`packages: []\nregistry: ${registry}\ncatalog:\n${Object.entries(pins)
			.map(([name, version]) => `  "${name}": ${version}\n`)
			.join("")}`,
	);
});

export const pinnedApp = storyKit({
	after: {
		// The packed create-app carries the starter as its template, so it is packed once the starter is complete.
		*starter({ archives, root }) {
			const createApp = join(root, "packed/create-app");
			yield* (yield* FileSystem.FileSystem).makeDirectory(join(createApp, "package"), { recursive: true });
			yield* packTemplate(join(root, "examples/starter"), join(createApp, "package/template.json"), "main");
			yield* packFixture(
				createApp,
				{ bin: { "create-app": "cli.js" }, dependencies: { [CHANGED]: "1.0.0" }, name: CREATE_APP, type: "module", version: "1.0.0" },
				archives[CREATE_APP],
				{ "cli.js": CLI },
			);
		},
	},
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "packed-starter-pins-" });
		const { url: registry } = yield* fixtureRegistry(root, [
			{ declarations: NPM["index.d.ts"], manifest: { name: CHANGED, types: "index.d.ts", version: "1.0.0" } },
			{ manifest: { description: "published on npm", name: UNCHANGED, version: "1.0.0" } },
			{ manifest: { name: CREATE_APP, version: "1.0.0" } },
		]);
		yield* writeStarter(join(root, "examples/starter"), registry);
		yield* fs.symlink(join(process.cwd(), "script"), join(root, "script"));
		const archives = {
			[CHANGED]: join(root, "changed.tgz"),
			[CREATE_APP]: join(root, "create-app.tgz"),
			[UNCHANGED]: join(root, "unchanged.tgz"),
		} as const;
		for (const [folder, manifest, files] of [
			["changed", { name: CHANGED, types: "index.d.ts", version: "1.0.0" }, PULL_REQUEST],
			["unchanged", { description: "built by the pull request", name: UNCHANGED, version: "1.0.0" }, {}],
		] as const) {
			yield* fs.makeDirectory(join(root, "packages", folder), { recursive: true });
			yield* writeJson(join(root, "packages", folder, "package.json"), manifest);
			yield* packFixture(join(root, "packed", folder), manifest, archives[manifest.name], files);
		}
		yield* fs.makeDirectory(join(root, ".changeset"));
		yield* fs.writeFileString(join(root, ".changeset/ports.md"), `---\n"${CHANGED}": minor\n---\n\n### Added\n\n- Ports.\n`);
		return { archives, registry, root };
	},
	layer: NodeServices.layer,
	name: "packed starter with npm pins",
	stages: ["starter"],
	verbs: ({ archives, registry, root }, story) => ({
		generatesAndRunsApp: () => {
			story.tell("the packed starter job generates and installs the app, then runs its ready script");
			return generateStarter(
				root,
				root,
				Object.entries(archives).map(([name, tarball]) => ({ directory: root, manifest: { name, version: "1.0.0" }, tarball })),
			).pipe(
				Effect.flatMap(({ folder }) => runStarter(join(root, folder), "postgres://localhost/starter-story")),
				Effect.provide(ConfigProvider.layerAdd(ConfigProvider.fromUnknown({ "npm_config_registry": registry }), { asPrimary: true })),
				Effect.match({ onFailure: (error) => error.message, onSuccess: () => "passed" }),
			);
		},
		installedUnchanged: Effect.fn("PinnedApp.installedUnchanged")(function* () {
			return yield* (yield* FileSystem.FileSystem).readFileString(join(root, "starter/node_modules", UNCHANGED, "package.json"));
		}),
	}),
});

export const starterDebt = pinnedApp.trait("starter", "the starter's quality-baseline.jsonl records one finding", function* ({ root }) {
	yield* (yield* FileSystem.FileSystem).writeFileString(
		join(root, "examples/starter/quality-baseline.jsonl"),
		'{"path":"tooling.ts","rule":"structure/max-lines","count":1}\n',
	);
});
