import { Effect } from "effect";
import { runCli } from "#test/cli.ts";
import { cliAnswer } from "#test/cliAnswer.ts";
import type { createEngine } from "#test/createEngine.ts";

export type Engine = ReturnType<typeof createEngine> extends Generator<unknown, infer TEngine, never> ? TEngine : never;

export const createAppIn = Effect.fn("CreateAppStory.createAppIn")(function* (engine: Engine, args: readonly string[]) {
	if (!engine.packed) {
		yield* engine.source.pack();
		engine.packed = true;
	}
	if (args[0] !== undefined) {
		engine.app = args[0];
	}
	const result = yield* runCli(engine.root, engine.cli, engine.options.gitAvailable ?? true, args, engine.environment);
	engine.printed = result.stdout;
	const answer = cliAnswer(result, engine.root, () => "created");
	engine.answers.push(answer);
	return answer;
});

export const generateApp = Effect.fn("CreateAppStory.generateApp")(function* (engine: Engine, args: readonly string[]) {
	const answer = yield* createAppIn(engine, args);
	if (answer !== "created") {
		return yield* Effect.die(new Error(`create-app ${args.join(" ")} did not create the app: ${answer}`));
	}
});
