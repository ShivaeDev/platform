import { Effect, Queue } from "effect";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type ChangeFeedEngine, changeFeedEngine, type FeedTiming } from "#test/changeFeedEngine.ts";
import { instrumentedClient } from "#test/changeFeedListener.ts";
import { changeFeedVerbs } from "#test/changeFeedVerbs.ts";
import { onPostgres } from "#test/engines.ts";
import { listenerVerbs, startFeed } from "#test/listenerVerbs.ts";

export const changeFeed = storyKit({
	...onPostgres,
	create: changeFeedEngine,
	inspect: ({ controls, logs }: ChangeFeedEngine) => ({ history: controls.history, logs, payloads: controls.payloads }),
	name: "change feed",
	stages: ["listener", "feed", "readers"],
	verbs: (engine: ChangeFeedEngine, story) => ({ ...changeFeedVerbs(engine, story.tell), ...listenerVerbs(engine, story.tell) }),
});

export function listenerCleanupStalls() {
	return changeFeed.trait("listener", "closing the listener runs a cleanup that never finishes", ({ controls }) =>
		Effect.sync(() => {
			controls.cleanupStalls = true;
		}),
	);
}

export function feedListens(timing?: FeedTiming) {
	const line = timing === undefined ? "" : `, with a heartbeat timeout of ${String(timing.heartbeatTimeout)}`;
	return changeFeed.trait("feed", `the change feed listens on its own channel${line}`, function* (engine) {
		engine.timing.current = timing ?? engine.timing.current;
		yield* startFeed(engine, engine.channel, instrumentedClient(engine.client, engine.controls, engine.events, engine.stalledCleanup));
		yield* Queue.take(engine.events.listeners);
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
