import { basename } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { Command } from "effect/cli";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { example } from "#test/example.ts";
import { packagedScript } from "#test/packagedScript.ts";
import { EXAMPLE, scriptProcess } from "#test/scriptProcess.ts";

interface Engine {
	file: string;
	greeting: string | undefined;
	process: Effect.Success<ReturnType<typeof scriptProcess>> | undefined;
}

export const scripts = storyKit({
	create() {
		const engine: Engine = { file: EXAMPLE, greeting: "Hello", process: undefined };
		return engine;
	},
	layer: NodeServices.layer,
	name: "defined script process",
	stages: ["configuration"],
	verbs: (engine, story) => {
		function running() {
			if (engine.process === undefined) {
				throw new Error("Start the script before observing it");
			}
			return engine.process;
		}
		const started = Effect.fn("ScriptStory.started")(function* (file: string, args: readonly string[]) {
			story.tell(`${basename(file)} starts with ${args.join(" ")}`);
			engine.process = yield* scriptProcess(file, engine.greeting);
			yield* engine.process.start(args);
		});
		return {
			finished: () => Effect.suspend(() => running().finished()),
			interrupt: () => {
				story.tell("the script receives Ctrl-C");
				return Effect.suspend(() => running().interrupt());
			},
			runImported: (...args: readonly string[]) => {
				story.tell(`a test imports the script and runs its command with ${args.join(" ")}`);
				return Effect.flip(Command.runWith(example, { version: "" })(args)).pipe(Effect.scoped);
			},
			start: (...args: readonly string[]) => started(engine.file, args),
			startSource: (...args: readonly string[]) => started(engine.file.replace("bin.ts", "cli.ts"), args),
			waiting: () => Effect.suspend(() => running().waiting()),
		};
	},
});

export const missingGreeting = scripts.trait("configuration", "SCRIPT_GREETING is absent from the environment", (engine) => {
	engine.greeting = undefined;
});

export const packagedAsGreeter = scripts.trait("configuration", "package.json 2.5.0 starts the script through its bin named greeter", (engine) =>
	Effect.map(packagedScript, (file) => {
		engine.file = file;
	}),
);
