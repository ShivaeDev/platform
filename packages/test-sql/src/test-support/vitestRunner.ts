import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import type { TaskMeta } from "vitest";
import { runVitest } from "@shivaedev/test/adapters/runVitest.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { testDatabase } from "#test/postgres.ts";
import type { CloneObservation } from "#test/timeoutApp.ts";

export type ConsumerStory = "the first story" | "the next story" | "the isolated story";
export type TimeoutStory = "the hanging story" | "the next story";

declare module "vitest" {
	interface TaskMeta {
		consumer?: {
			role: ConsumerStory;
			harness?: readonly string[];
			body?: readonly string[];
			isolated?: { transaction: "open" | "none"; items: readonly string[]; otherConnection: readonly string[] };
		};
		timeout?: { role: TimeoutStory; database: string; wrote: readonly string[]; closedBeforeSetup?: CloneObservation | undefined };
	}
}

interface InnerStory {
	readonly meta: TaskMeta;
	readonly outcome: string;
}

interface InnerRun {
	readonly stories: readonly InnerStory[];
	readonly uncaught: readonly string[];
}

function storyOutcome(state: string, errors: readonly string[]) {
	return errors.some((message) => message.startsWith("Test timed out")) ? "timed out" : state;
}

const runFixture = Effect.fnUntraced(function* (file: string, hookTimeout?: number) {
	const result = yield* runVitest({
		...(hookTimeout === undefined ? {} : { hookTimeout }),
		include: `src/test-support/${file}`,
		root: fileURLToPath(new URL("../..", import.meta.url)),
	});
	return {
		stories: result.tests.map((test) => ({
			meta: test.meta,
			outcome: storyOutcome(test.state, test.errors),
		})),
		uncaught: [...result.moduleErrors, ...result.unhandledErrors].map(String),
	};
});

export const vitestRunner = storyKit({
	clock: "test",
	create: () => Effect.succeed<{ run: InnerRun }>({ run: { stories: [], uncaught: [] } }),
	inspect: ({ run }) => run,
	name: "vitest runner",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => {
		function consumer(role: ConsumerStory) {
			return Effect.sync(() => engine.run.stories.find(({ meta }) => meta.consumer?.role === role)?.meta.consumer);
		}
		function timeout(role: TimeoutStory) {
			return Effect.sync(() => engine.run.stories.find(({ meta }) => meta.timeout?.role === role));
		}
		return {
			closedBeforeNextSetup: () => {
				story.tell("the story reads the previous clone’s PostgreSQL state before the next setup");
				return Effect.gen(function* () {
					const hanging = (yield* timeout("the hanging story"))?.meta.timeout?.database;
					const next = (yield* timeout("the next story"))?.meta.timeout?.closedBeforeSetup;
					return next === undefined
						? "not observed"
						: { ...next, database: next.database === hanging ? "the hanging story's database" : "another database" };
				});
			},
			consumerOutcomes: () => {
				story.tell("the story reads the consumer stories’ outcomes");
				return Effect.sync(() => engine.run.stories.map(({ outcome }) => outcome));
			},
			isolatedBlockSaw: (what: "a transaction" | "its starting items" | "another connection") => {
				story.tell(`the story reads what the isolated block saw: ${what}`);
				return Effect.map(consumer("the isolated story"), (meta) => {
					const isolated = meta?.isolated;
					if (what === "a transaction") {
						return isolated?.transaction;
					}
					return what === "its starting items" ? isolated?.items : isolated?.otherConnection;
				});
			},
			itemsSeen: (role: ConsumerStory, when: "harness" | "body") => {
				story.tell(`the story reads the items ${role} saw in its ${when}`);
				return Effect.map(consumer(role), (meta) => meta?.[when]);
			},
			runConsumerStories: () => {
				story.tell("Vitest runs a rollback consumer's stories in one file");
				return Effect.map(runFixture("vitestConsumer.ts"), (run) => {
					engine.run = run;
				});
			},
			runTimeoutStories: () => {
				story.tell("Vitest runs a story that hangs past its timeout with a job worker running, then the next story");
				return Effect.map(runFixture("timeoutStories.ts", 50), (run) => {
					engine.run = run;
				});
			},
			timeoutStoryOutcome: (role: TimeoutStory) => {
				story.tell(`the story reads how ${role} ended`);
				return Effect.map(timeout(role), (inner) => inner?.outcome);
			},
			uncaughtErrors: () => {
				story.tell("the story reads the inner Vitest run’s uncaught errors");
				return Effect.sync(() => engine.run.uncaught);
			},
			workerWrote: (role: TimeoutStory) => {
				story.tell(`the story reads the items written by ${role}’s worker`);
				return Effect.map(timeout(role), (inner) => inner?.meta.timeout?.wrote);
			},
		};
	},
});
