import { ConfigProvider, Console, Effect } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { biomeReport } from "#biome/report.ts";
import { program } from "#cli/program.ts";
import { services } from "#services.ts";
import { capturing } from "#testing/adapters/cli.ts";
import { defaultTree, removeSeededTrees } from "#testing/adapters/tree.ts";

interface ReportEngine {
	readonly commands: string[];
	failure: string;
	readonly root: string;
}

export const biomeReports = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const engine: ReportEngine = { commands: [], failure: "", root: defaultTree() };
		return engine;
	},
	layer: services,
	name: "Biome reports",
	stages: [],
	verbs: (engine, story) => ({
		biomeCommands: () => Effect.sync(() => engine.commands),
		failure: () => Effect.sync(() => engine.failure),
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
		requestsReportForUnknownCommand: Effect.fn("BiomeReports.requestsReportForUnknownCommand")(function* () {
			story.tell("quality asks Biome for a report of a command Biome does not know");
			const failure = yield* biomeReport(engine.root, ["unknown-command"]).pipe(Effect.flip);
			engine.failure = failure.message;
		}),
	}),
});
