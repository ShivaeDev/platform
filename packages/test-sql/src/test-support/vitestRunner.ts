import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { runVitest, type VitestRunResult } from "@shivaedev/test-story/server/runner/adapters/runVitest.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { testDatabase } from "#test/postgres.ts";
import type { PreviousStory } from "#test/timeoutApp.ts";

declare module "vitest" {
	interface TaskMeta {
		items?: readonly string[];
		previousStory?: PreviousStory;
	}
}

function ending(state: string, errors: readonly string[]) {
	return errors.some((message) => message.startsWith("Test timed out")) ? "timed out" : state;
}

export const vitestRunner = storyKit({
	clock: "test",
	create: () => Effect.succeed<{ result: VitestRunResult | undefined }>({ result: undefined }),
	inspect: ({ result }) => result,
	name: "vitest runner",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => {
		const run = Effect.fnUntraced(function* (file: string, hookTimeout?: number) {
			engine.result = yield* runVitest({
				...(hookTimeout === undefined ? {} : { hookTimeout }),
				include: `src/test-support/${file}`,
				root: fileURLToPath(new URL("../..", import.meta.url)),
			});
		});
		return {
			endings: () => {
				story.tell("the story reads how each inner story ended and which errors nobody caught");
				return Effect.sync(() => [
					...(engine.result?.tests ?? []).map(({ errors, state }) => ending(state, errors)),
					...(engine.result?.moduleErrors ?? []),
					...(engine.result?.unhandledErrors ?? []),
				]);
			},
			itemsSeen: () => {
				story.tell("the story reads the items that each inner story saw");
				return Effect.sync(() => engine.result?.tests.map(({ meta }) => meta.items));
			},
			leftByHangingStory: () => {
				story.tell("the story reads what the hanging story left when the next one started");
				return Effect.sync(() => engine.result?.tests.at(-1)?.meta.previousStory);
			},
			runConsumer: () => {
				story.tell("Vitest runs one story that writes, one that commits in an isolated block and one that reads");
				return run("vitestConsumer.ts");
			},
			runHangingStory: () => {
				story.tell("Vitest runs a story that hangs past its timeout, then the next one");
				return run("timeoutStories.ts", 50);
			},
		};
	},
});
