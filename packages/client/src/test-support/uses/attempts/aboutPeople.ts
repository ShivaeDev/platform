import { Schema } from "effect";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

const Person = { more: Schema.Boolean, person: Schema.String };
function photos(person: string) {
	return api.bodyPhotos.of(person).sets.query();
}

export const Week = part("Week", {
	props: Person,
	queries: ({ person }) => ({ days: [photos(person)] }),
	state: { typed: "" },
	view: (h, { days, person, set, typed }) => [
		h.p(`${person} has ${days.length}`),
		Input(h, "Words")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
	],
});
export const Outcome = part("Outcome", {
	props: Person,
	queries: ({ person }) => ({ sets: asResult(photos(person)) }),
	state: { typed: "" },
	view: (h, { person, set, sets, typed }) => [
		h.p(`${person} is ${sets._tag}`),
		Input(h, "Words")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
	],
});
export const More = part("More", {
	props: Person,
	queries: ({ more, person }) => ({ again: more ? photos(person) : null, sets: photos(person) }),
	state: { typed: "" },
	view: (h, { again, person, set, typed }) => [
		h.p(`${person} ${again === null ? "less" : "more"}`),
		Input(h, "Words")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
	],
});

export const Count = part("Count", {
	props: { person: Schema.String },
	queries: ({ person }) => ({ sets: photos(person) }),
	view: (h, { person, sets }) => h.p(`${person} has ${sets.length} sets`),
});
export const Last = part("Last", {
	props: { person: Schema.String, words: Schema.String },
	queries: ({ person }) => ({ sets: photos(person) }),
	view: (h, { sets, words }) => h.p(`${words} ${sets[0]?.day}`),
});
