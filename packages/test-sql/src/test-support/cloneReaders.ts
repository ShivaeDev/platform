import { type Context, Effect, Queue } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PostgresTestDatabase, type PostgresTestServices } from "#server/database.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { ITEMS_KEY, items, itemsDatabase, testDatabase, writeItem } from "#test/postgres.ts";

interface Reader {
	readonly clone: Context.Context<PostgresTestDatabase | PostgresTestServices>;
	refreshes: number;
	readonly results: Queue.Dequeue<readonly string[], unknown>;
}

export const cloneReaders = storyKit({
	clock: "test",
	create: () => Effect.succeed(new Map<string, Reader>()),
	inspect: (readers) => ({ readers: Object.fromEntries([...readers].map(([name, { refreshes }]) => [name, refreshes])) }),
	layer: makePostgresTestLayer(itemsDatabase),
	name: "readers of clones",
	runIf: testDatabase,
	stages: ["readers"],
	verbs: (readers, story) => {
		function reader(name: string) {
			const found = readers.get(name);
			return found === undefined ? Effect.die(new Error(`${name} reads no clone`)) : Effect.succeed(found);
		}
		return {
			nextItems: (name: string) => {
				story.tell(`${name} receives the next items`);
				return Effect.flatMap(reader(name), ({ results }) => Queue.take(results));
			},
			refreshes: (name: string) => {
				story.tell(`the story reads how often ${name} was told to refresh`);
				return Effect.map(reader(name), (found) => found.refreshes);
			},
			writeBeside: (name: string, value: string) => {
				story.tell(`the story commits the item "${value}" in the database that ${name} reads`);
				return Effect.flatMap(reader(name), ({ clone }) =>
					transact(Effect.andThen(writeItem(value), invalidateOnCommit([ITEMS_KEY]))).pipe(Effect.provideContext(clone)),
				);
			},
		};
	},
});

export function readsOwnClone(name: string) {
	return cloneReaders.trait("readers", `${name} reads the items of a clone of its own`, function* (readers) {
		const clone = yield* (yield* PostgresTestDatabase).isolated;
		yield* Effect.gen(function* () {
			const reactivity = yield* Reactivity.Reactivity;
			const reader: Reader = { clone, refreshes: 0, results: yield* reactivity.query([ITEMS_KEY], items) };
			const unregister = reactivity.registerUnsafe([ITEMS_KEY], () => {
				reader.refreshes += 1;
			});
			yield* Effect.addFinalizer(() => Effect.sync(unregister));
			readers.set(name, reader);
		}).pipe(Effect.provideContext(clone));
	});
}
