import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { onPostgres } from "#test/engines.ts";
import { transactionEngine } from "#test/transactionEngine.ts";
import { transactionVerbs } from "#test/transactionVerbs.ts";

export const transactions = storyKit({
	...onPostgres,
	create: transactionEngine,
	inspect: ({ announced, logs }) => ({ announced, logs }),
	name: "transactions",
	stages: ["subscribers"],
	verbs: (engine, story) => transactionVerbs(engine, story.tell),
});

export function watching(...keys: readonly string[]) {
	return transactions.trait("subscribers", `readers of ${keys.join(", ")} are waiting`, function* ({ announced, reactivity }) {
		for (const key of keys) {
			const stop = reactivity.registerUnsafe([key], () => announced.push(key));
			yield* Effect.addFinalizer(() => Effect.sync(stop));
		}
	});
}

export function readerThrows(key: string) {
	return transactions.trait("subscribers", `the reader of ${key} throws`, function* ({ reactivity }) {
		const stop = reactivity.registerUnsafe([key], () => {
			throw new Error("reader threw");
		});
		yield* Effect.addFinalizer(() => Effect.sync(stop));
	});
}
