import type { PushMessage } from "#server/PushMessage.ts";
import { type Notes, PEARS_READY } from "#test/fixture.ts";

export type NotesMessage = PushMessage<typeof Notes>;

export function commentMessage({ author, noteId }: { readonly author: string; readonly noteId: string }): NotesMessage {
	return { body: "Open it to read more.", route: `/notes/${noteId}`, title: `${author} wrote on your note` };
}

export function frostMessage(plant: string): NotesMessage {
	return { body: "It gets cold tonight.", stays: { lifetime: "8 hours" }, title: `Bring in the ${plant}` };
}

export function harvestMessage(plant: string): NotesMessage {
	return { body: "It is ripe today.", stays: { chip: "Harvest", lifetime: "14 hours" }, title: `Pick the ${plant}` };
}

export function leakMessage(plant: string): NotesMessage {
	return { body: "Close the tap.", title: `The ${plant} stands in water` };
}

export function pearsMessage(done: number) {
	const stays = { countdown: PEARS_READY, lifetime: "8 hours", progress: done } as const;
	return { body: `${done * 100} % dry`, stays, title: "Pears in the dryer" } satisfies NotesMessage;
}

export function taskMessage(id: string, mood: "dry" | "wet") {
	return {
		body: "Today is the day.",
		buttons: [
			{ answer: { _tag: "Log", noteId: id }, title: "Watered it" },
			{ opens: `/notes/${id}`, title: "Look" },
		],
		from: "Garden, via Claude",
		look: `garden/${mood}`,
		stays: { key: id, lifetime: "8 hours" },
		title: `Water the ${id}`,
	} satisfies NotesMessage;
}
