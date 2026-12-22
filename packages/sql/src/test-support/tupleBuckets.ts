import { Effect, Order } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import { type DiaryEntry, diaryEntries } from "#test/diaryEntries.ts";
import { onPostgres } from "#test/engines.ts";

type Day = number | null;

function dayWords(day: Day) {
	return day === null ? "no day" : `day ${day}`;
}

const tupleBucketsEngine = Effect.fnUntraced(function* () {
	const { entries, keys } = yield* diaryEntries;
	const woken: string[] = [];
	return {
		entries,
		entry: yield* entries.insert({ day: 1, note: "first", ownerId: "alice" }),
		keys,
		reactivity: yield* Reactivity.Reactivity,
		woken,
	};
});

export const tupleBuckets = storyKit({
	...onPostgres,
	create: tupleBucketsEngine,
	name: "diary days",
	stages: ["readers"],
	verbs: ({ entries, entry, woken }, story) => {
		function wokenBy<A, E, R>(line: string, write: Effect.Effect<A, E, R>) {
			return Effect.suspend(() => {
				story.tell(line);
				return Effect.map(write, () => woken.splice(0).toSorted(Order.String));
			});
		}
		return {
			wokenByDelete: () => wokenBy("alice's entry is deleted", entries.delete(entry.id)),
			wokenByEdit: (day: Day, note: string) => wokenBy(`alice's entry for ${dayWords(day)} says ${note}`, entries.update({ ...entry, day, note })),
			wokenByEntry: (ownerId: string, day: Day) =>
				wokenBy(`${ownerId} writes an entry for ${dayWords(day)}`, entries.insert({ day, note: "new", ownerId })),
		};
	},
});

export function diaryReaders() {
	return tupleBuckets.trait("readers", "readers of alice, of her days 1 and 2 and of bob's day 1 are waiting", function* (engine) {
		const { bucket } = engine.keys;
		const readers = {
			alice: bucket.ownerId("alice"),
			"alice day 1": bucket.ownerDay({ day: 1, ownerId: "alice" }),
			"alice day 2": bucket.ownerDay({ day: "2", ownerId: "alice" }),
			"bob day 1": bucket.ownerDay({ day: 1, ownerId: "bob" }),
		};
		for (const [reader, key] of Object.entries(readers)) {
			const stop = engine.reactivity.registerUnsafe(readKeys([key]), () => engine.woken.push(reader));
			yield* Effect.addFinalizer(() => Effect.sync(stop));
		}
	});
}

export function readsLatestPerDay(label: string, where: FindManyFilter<typeof DiaryEntry>) {
	return tupleBuckets.trait("readers", `a live query reads ${label}, the newest per owner and day`, function* (engine) {
		const stops: (() => void)[] = [];
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				for (const stop of stops) {
					stop();
				}
			}),
		);
		yield* engine.entries.latestPerGroup({ limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["ownerId", "day"], where }).pipe(
			Effect.provideService(ReadRecorder, (keys) =>
				Effect.sync(() => stops.push(engine.reactivity.registerUnsafe(readKeys(keys), () => engine.woken.push(label)))),
			),
			Effect.orDie,
		);
	});
}
