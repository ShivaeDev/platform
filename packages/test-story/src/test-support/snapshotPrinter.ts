import { join } from "node:path";
import process from "node:process";
import { Effect, Schema } from "effect";
import { engineSnapshot } from "#server/adapters/engineSnapshot.ts";
import { storyKit } from "#server/storyKit.ts";

interface Printer {
	readonly loaves: number;
}

const snapshotTest = {
	file: join(process.cwd(), "src", "snapshot.spec.ts"),
	name: "prints a bakery",
	stack: undefined,
};

function nativeBakeryState(engine: Printer) {
	const counters = { loaves: engine.loaves };
	const state = {
		counters,
		duplicate: counters,
		identifier: 9007199254740993n,
		ingredients: new Map<unknown, unknown>([[{ grain: "rye" }, 2]]),
		marker: Symbol("waiting"),
		orders: new Set(["rye", "oat"]),
		problem: new RangeError("capacity exceeded"),
	};
	return { ...state, self: counters };
}

function unreadable(): never {
	throw new Error("inventory is closed");
}

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Unknown));

export const snapshotPrinter = storyKit({
	create: () => ({ loaves: 0 }),
	name: "snapshot printer",
	stages: [],
	verbs: (printer, story) => ({
		printed: (value: unknown) =>
			Effect.sync(() => {
				story.tell("the printer prints the bakery's snapshot");
				return engineSnapshot({ engine: printer, inspect: () => value, name: "bakery" }, snapshotTest);
			}),
		printedNativeValues: () =>
			Effect.sync(() => {
				story.tell("the printer prints a bakery of native values");
				const lines = engineSnapshot({ engine: printer, inspect: nativeBakeryState, name: "bakery" }, snapshotTest);
				return decodeJson(lines.slice(1).join(""));
			}),
		printedUnreadable: () =>
			Effect.sync(() => {
				story.tell("the printer prints a bakery whose inspect hook throws");
				return engineSnapshot({ engine: printer, inspect: unreadable, name: "bakery" }, snapshotTest);
			}),
	}),
});
