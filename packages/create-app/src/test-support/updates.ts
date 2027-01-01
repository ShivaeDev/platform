import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect, Schema } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appReadouts } from "#test/appReadouts.ts";
import { changedFiles } from "#test/changedFiles.ts";
import { appFolder, runCli } from "#test/cli.ts";
import { cliAnswer } from "#test/cliAnswer.ts";
import { commitAll } from "#test/commitAll.ts";
import { createEngine } from "#test/createEngine.ts";
import { releases } from "#test/releases.ts";
import { templateSource } from "#test/templateSource.ts";
import { updateProcesses, updateTypecheck } from "#test/updateProcesses.ts";

const decodeManifest = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)));

export const updates = storyKit({
	*create() {
		const engine = yield* createEngine();
		const original = engine.source.starter;
		engine.source = templateSource(dirname(dirname(engine.cli)));
		cpSync(original, engine.source.starter, {
			filter: (path) => !["node_modules", "dist", "coverage", ".env.local"].includes(path.split("/").at(-1) ?? ""),
			recursive: true,
		});
		const starterManifest = join(engine.source.starter, "package.json");
		const typecheck = updateTypecheck(engine.source.starter);
		yield* appFolder(engine.root);
		const registry = yield* releases(dirname(engine.root));
		const manifest = join(dirname(dirname(engine.cli)), "package.json");
		const target = join(engine.root, "my-app");
		const environment = [
			...engine.environment,
			`npm_config_registry=${registry.origin}`,
			`npm_config_cache=${join(dirname(engine.root), "npm-cache")}`,
		];
		// Only the release of create-app comes from here. The app's own scripts need the real registry.
		const fetched = [`pnpm_config_registry=${registry.origin}`];
		const young: string[] = [];
		const installed: Record<string, string> = {};
		const processes = { installationError: "", installed, result: { exitCode: 0, stderr: "", stdout: "" }, young };
		return {
			...engine,
			generator: (version: string) => {
				writeFileSync(manifest, JSON.stringify({ ...decodeManifest(readFileSync(manifest, "utf8")), version }));
			},
			processes,
			publish: (version: string) => registry.publish(version, engine.source.output),
			run: (args: readonly string[], cwd: string) =>
				Effect.gen(function* () {
					if (args[0] !== "my-app") {
						yield* updateProcesses(engine.root, processes);
					}
					const starterPackage: { readonly scripts: { typecheck: string } } = JSON.parse(readFileSync(starterManifest, "utf8"));
					starterPackage.scripts.typecheck = typecheck;
					writeFileSync(starterManifest, JSON.stringify(starterPackage, null, "\t"));
					yield* engine.source.pack();
					processes.result = yield* runCli(engine.root, engine.cli, true, args, [...environment, ...(args[0] === "resource" ? fetched : [])], cwd);
					return processes.result;
				}),
			target,
		};
	},
	inspect: (engine) => ({ answers: engine.answers, root: engine.root }),
	layer: NodeServices.layer,
	name: "starter update",
	stages: ["previous", "created", "customized", "current"],
	verbs: (engine, story) => ({
		addResource: Effect.fn("CreateAppStory.addResource")(function* (name: string) {
			story.tell(`my-app runs create-app resource ${name}`);
			const result = yield* engine.run(["resource", name], engine.target);
			return cliAnswer(result, engine.root, (stdout) => stdout.trim());
		}),
		...appReadouts(() => engine.target),
		answer: () => Effect.sync(() => engine.answers.at(-1) ?? "create-app has not run"),
		changedFiles: () => changedFiles(engine.target),
		commit: () => {
			story.tell("my-app commits its edits");
			return commitAll(engine.target, "Edit the app");
		},
		discard: () => {
			story.tell("my-app runs git reset --hard");
			return isolatedGit(engine.target, ["reset", "--hard"]);
		},
		siblings: () =>
			Effect.map(isolatedGit(engine.root, ["show", ":upgrade.txt"]), (staged) => ({
				"added.txt": readFileSync(join(engine.root, "added.txt"), "utf8"),
				"upgrade.txt": readFileSync(join(engine.root, "upgrade.txt"), "utf8"),
				"upgrade.txt as staged": staged.stdout,
			})),
		update: () => {
			story.tell("my-app runs create-app update");
			return engine.run(["update"], engine.target).pipe(
				Effect.map((result) => {
					const answer = cliAnswer(result, engine.root, (stdout) => stdout.trim());
					engine.answers.push(answer);
					return answer;
				}),
			);
		},
	}),
});
