import { Deferred, Effect } from "effect";
import { storyKit } from "#server/storyKit.ts";

class Draft {
	readonly words = 3;
}

function desk(published: string[], tell: (line: string) => void) {
	return {
		phones: Effect.fnUntraced(function* (source: string) {
			tell(`the phone rings at ${source}`);
			yield* Effect.yieldNow;
		}),
		publishes: (title: string, ..._details: readonly unknown[]) =>
			Effect.sync(() => {
				published.push(title);
			}),
		shouts: (word: string) => {
			tell(`everyone hears ${word}`);
		},
		waits: (paper: Deferred.Deferred<void>) => Deferred.await(paper),
	};
}

export const newsroom = storyKit({
	create: (): string[] => [],
	name: "newsroom",
	run: {
		maxSteps: 3,
		*step(published, tell) {
			yield* Effect.yieldNow;
			published.push("weather");
			tell("a story comes in");
		},
	},
	stages: [],
	verbs: (published, story) => ({
		alice: desk(published, story.tell),
		counted: () => Effect.sync(() => published.length),
		draft: () => new Draft(),
		headlines: () => [...published],
	}),
});
