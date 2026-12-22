import { Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { makeCapture } from "@shivaedev/changes/capture.ts";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { bucketRows } from "#test/bucketRows.ts";
import { changeKeysVerbs, keysIn } from "#test/changeKeysVerbs.ts";
import { onPostgres } from "#test/engines.ts";

export const changeKeys = storyKit({
	...onPostgres,
	create: () =>
		Effect.gen(function* () {
			const woken: string[] = [];
			return {
				capture: yield* makeCapture<unknown>(),
				reactivity: yield* Reactivity.Reactivity,
				records: yield* bucketRows,
				sql: yield* SqlClient.SqlClient,
				woken,
			};
		}),
	inspect: ({ woken }) => ({ woken }),
	name: "change keys",
	stages: ["readers"],
	verbs: (engine, story) => changeKeysVerbs(engine, story.tell),
});

export function readersOf(...words: readonly string[]) {
	return changeKeys.trait("readers", `readers of ${words.join(", ")} are waiting`, function* ({ reactivity, records, woken }) {
		for (const word of words) {
			const stop = reactivity.registerUnsafe(readKeys(keysIn(records.keys, [word])), () => woken.push(word));
			yield* Effect.addFinalizer(() => Effect.sync(stop));
		}
	});
}
