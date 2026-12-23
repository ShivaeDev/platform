import { Effect } from "effect";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type ChangeFeedEngine, changeFeedEngine } from "#test/changeFeedEngine.ts";
import { changeFeedVerbs } from "#test/changeFeedVerbs.ts";
import { onPostgres } from "#test/engines.ts";
import { startFeed } from "#test/startFeed.ts";

export const changeFeed = storyKit({
	...onPostgres,
	create: changeFeedEngine,
	inspect: ({ logs, payloads }: ChangeFeedEngine) => ({ logs, payloads }),
	name: "change feed",
	stages: ["feed", "readers"],
	verbs: (engine: ChangeFeedEngine, story) => changeFeedVerbs(engine, story.tell),
});

export function feedListens() {
	return changeFeed.trait("feed", "the change feed listens on its own channel", function* (engine) {
		yield* startFeed(engine, engine.channel);
		engine.heard.length = 0;
	});
}

export function readersOf(...names: readonly string[]) {
	return changeFeed.trait("readers", `readers of ${names.map((name) => name.slice(0, 20)).join(", ")} are waiting`, function* (engine) {
		const { heard, keys, reactivity } = engine;
		for (const name of names) {
			const [kind, value] = name.split(" ");
			const key = kind === "list" ? keys.bucket.list(Number(value)) : keys.item(Number(value));
			const watched = kind === "list" || kind === "row" ? readKeys([key]) : [name];
			const stop = reactivity.registerUnsafe(watched, () => heard.push(name));
			yield* Effect.addFinalizer(() => Effect.sync(stop));
		}
	});
}
