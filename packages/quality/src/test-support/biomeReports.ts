import { ConfigProvider, Console, Effect } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { program } from "#cli/program.ts";
import { capturing } from "#testing/adapters/cli.ts";
import { sharedServices } from "#testing/adapters/sharedServices.ts";
import { defaultTree, removeSeededTrees } from "#testing/adapters/tree.ts";

interface ReportEngine {
	readonly commands: string[];
	readonly root: string;
}

export const biomeReports = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const engine: ReportEngine = { commands: [], root: defaultTree() };
		return engine;
	},
	layer: sharedServices,
	name: "Biome reports",
	stages: [],
	verbs: (engine, story) => ({
		biomeCommands: () => Effect.sync(() => engine.commands),
		lintsInFull: Effect.fn("BiomeReports.lintsInFull")(function* () {
			story.tell("the author runs quality lint --full");
			const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
			const recording = ChildProcessSpawner.ChildProcessSpawner.of({
				...spawner,
				spawn: (command) => {
					if (command._tag === "StandardCommand") {
						const [script, biomeCommand] = command.args.map(String);
						if (biomeCommand !== undefined && script?.endsWith("/biome/bin/biome") === true) {
							engine.commands.push(biomeCommand);
						}
					}
					return spawner.spawn(command);
				},
			});
			yield* program(["lint", "--full"], { cwd: engine.root, launch: { options: [], script: "quality" } }).pipe(
				Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env: { "HEAVY_PROCESS_LOCK": `${engine.root}/heavy.lock` } })),
				Effect.provideService(Console.Console, capturing({ stderr: "", stdout: "" })),
				Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recording),
			);
		}),
	}),
});
