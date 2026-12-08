import { Effect, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeChannel } from "#channel.ts";
import { collection, collectionInvalidationKeys, invalidationKeys, type Key, readKeys } from "#keys.ts";

export const rows = collection("rows", Schema.Number, { listId: Schema.Number, userId: Schema.String });
export const keyStory = storyKit({
	create: () =>
		Effect.gen(function* () {
			const provided = yield* Effect.serviceOption(Reactivity.Reactivity);
			const reactivity = provided._tag === "Some" ? provided.value : yield* Reactivity.make;
			const refreshed: string[] = [];
			const channel = makeChannel<Key>({
				key: JSON.stringify,
				name: "keys",
				owner: Effect.succeed("owner"),
				publish: (keys) => reactivity.invalidate(invalidationKeys(keys)),
			});
			return { channel, reactivity, refreshed };
		}),
	name: "record and bucket changes",
	stages: [],
	verbs: (engine, story) => ({
		inTransaction: <A, E, R>(body: Effect.Effect<A, E, R>) =>
			Effect.suspend(() => {
				story.tell("a transaction opens");
				return engine.channel.within(<TValue, TError, TRequirements>(work: Effect.Effect<TValue, TError, TRequirements>) =>
					Effect.tap(work, () => Effect.sync(() => story.tell("the transaction commits"))),
				)(body);
			}),
		invalidateCollection: (name: string) => {
			story.tell(`a committed bulk write refreshes ${name}`);
			return engine.reactivity.invalidate(collectionInvalidationKeys(name));
		},
		record: (keys: readonly Key[]) =>
			Effect.suspend(() => {
				story.tell(`the transaction records ${keys.map((key) => JSON.stringify(key)).join(", ")}`);
				return engine.channel.record(keys);
			}),
		refreshed: () => engine.refreshed,
		watch: (label: string, keys: readonly Key[]) =>
			Effect.acquireRelease(
				Effect.sync(() => {
					story.tell(`${label} watches ${keys.map((key) => JSON.stringify(key)).join(", ")}`);
					return engine.reactivity.registerUnsafe(readKeys(keys), () => engine.refreshed.push(label));
				}),
				(release) => Effect.sync(release),
			),
		withThrowingPublicationObserver: <A, E, R>(body: Effect.Effect<A, E, R>) =>
			Effect.provideService(body, engine.channel.Observer, (observation) => {
				if (observation._tag === "Published") {
					throw new Error("the publication observer threw");
				}
				return Effect.void;
			}),
	}),
});
