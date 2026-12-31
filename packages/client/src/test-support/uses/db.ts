import type { Bottle, Day, Entry, Item, LoggedSet, PhotoSet, Sound, Version, WeighInPlan } from "#test/uses/records.ts";

// What nobody has answered yet.
export const DECK: readonly Item[] = [
	{ id: "alien", title: "Alien" },
	{ id: "heat", title: "Heat" },
	{ id: "up", title: "Up" },
];

interface Stored {
	added: Set<string>;
	bottles: readonly Bottle[];
	changes: readonly { readonly id: number; readonly words: string }[];
	changesets: readonly { readonly id: string; readonly open: boolean; readonly title: string }[];
	chats: readonly Item[];
	clientNotes: Readonly<Record<string, readonly string[]>>;
	days: Readonly<Record<string, readonly Day[]>>;
	deck: readonly Item[];
	entries: readonly Entry[];
	entry: Version;
	eveningPhoto: string | null;
	invited: Set<string>;
	logged: readonly LoggedSet[];
	matches: readonly Item[];
	messages: readonly { readonly body: string; readonly id: string; readonly sentAt: Date }[];
	notes: readonly { readonly id: string; readonly words: string }[];
	photos: readonly PhotoSet[];
	photosOf: Readonly<Record<string, readonly PhotoSet[]>>;
	plan: { readonly decisionId: string; readonly item: Item } | null;
	repositories: readonly { readonly enabled: boolean; readonly id: string; readonly name: string }[];
	sound: Sound;
	testers: readonly { readonly id: string; readonly name: string }[];
	wantsWeighIn: boolean;
	weighIn: WeighInPlan & { readonly sleepArrives: boolean };
}

function fresh(): Stored {
	return {
		added: new Set<string>(),
		bottles: [{ capacityMl: 750, id: "steel", name: "Steel", openedAt: null }],
		changes: Array.from({ length: 50 }, (_, at) => ({ id: at + 1, words: `change ${at + 1}` })),
		changesets: [
			{ id: "c1", open: true, title: "Spring" },
			{ id: "c2", open: false, title: "Old" },
		],
		chats: Array.from({ length: 45 }, (_, at) => ({ id: `chat-${at + 1}`, title: `Chat ${at + 1}` })),
		clientNotes: { ada: ["Ada sleeps badly"], bob: ["Bob ran 5 km"] },
		days: {
			ada: [{ id: "a1", name: "Legs" }],
			bob: [{ id: "b1", name: "legs" }],
			cleo: [],
		},
		deck: DECK,
		entries: [
			{ addedBy: "Ada", id: "milk", inBasket: false, name: "Milk" },
			{ addedBy: "Bob", id: "rice", inBasket: false, name: "Rice" },
		],
		entry: { by: "Ada", text: "A door.", version: 1 },
		eveningPhoto: null,
		invited: new Set<string>(),
		logged: [],
		matches: [],
		messages: ["Slept well", "Knee hurts", "Rest day"].map((body, at) => ({ body, id: `m${at}`, sentAt: new Date(Date.UTC(2026, 11, 30 - at)) })),
		notes: [
			{ id: "a", words: "Alpha" },
			{ id: "b", words: "Beta" },
		],
		photos: Array.from({ length: 6 }, (_, at) => ({ day: `2026-12-0${at + 1}`, id: `set-${at + 1}` })),
		photosOf: { cleo: [{ day: "2026-11-30", id: "c1" }], dan: [{ day: "2026-10-31", id: "d1" }] },
		plan: { decisionId: "d1", item: { id: "heat", title: "Heat" } },
		repositories: [
			{ enabled: false, id: "tally", name: "tally" },
			{ enabled: true, id: "both", name: "both" },
		],
		sound: "off",
		testers: [
			{ id: "ada", name: "Ada" },
			{ id: "bob", name: "Bob" },
		],
		wantsWeighIn: true,
		weighIn: { at: null, sleepArrives: false, weekdays: [1, 4] },
	};
}

// What the host of the four apps has stored. Each story starts with it afresh.
export const db = fresh();
export function resetDb() {
	Object.assign(db, fresh());
}
