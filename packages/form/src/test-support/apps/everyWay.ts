import { Array, Equal, Order, Schema } from "effect";
import type { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { ClientId, ExerciseId, Id, studioForm } from "#test/apps/studio.ts";
import { shows } from "#test/page/formStory.ts";
import type { Content } from "#test/page/openForm.ts";

const Whole = Schema.Struct({
	address: Schema.Struct({ city: Schema.String, street: Schema.String }),
	clientId: Schema.NullOr(ClientId),
	exercise: Schema.NullOr(ExerciseId),
	id: Id,
	kind: Schema.Literals(["a", "b"]),
	note: Schema.String,
});
const WORDS = { city: "City", clientId: "Client", kind: "Kind", note: "Note", street: "Street" } as const;
const PLACES = ["city", "street", "clientId", "kind", "note"] as const;
type Hand = readonly (keyof typeof WORDS)[];
const ALL: readonly Hand[] = Array.makeBy(2 ** PLACES.length, (mask) => PLACES.filter((_place, at) => Math.floor(mask / 2 ** at) % 2 === 1));

export const everyWay = shows((server) => {
	const made = ALL.flatMap((hand, at) =>
		[true, false].map((isFirst) => {
			const Form = studioForm({ ...server.saves(Whole), name: `whole ${at} ${isFirst}` }, (each, { h, rest, save }) => {
				const draws: Readonly<Record<keyof typeof WORDS, () => View.Content<never, unknown>>> = {
					city: () => each.address.city(),
					clientId: () => each.clientId(),
					kind: () => each.kind(),
					note: () => each.note(),
					street: () => each.address.street(),
				};
				// Which fields a form places is known only while it runs, so the compiler can't count them.
				const mine = h.div.children(hand.map((place) => trusted<View.Content<never>>(draws[place]())));
				return [isFirst && mine, rest(), !isFirst && mine, save()];
			});
			return (h: Parameters<Content>[0]) => h.section.attr("data-hand", hand.join(" ")).children(Form(h, { exercise: null }));
		}),
	);
	return (h) => h.div.children(made.map((draws) => draws(h)));
});

function wordsOf(element: Element) {
	return (element.textContent ?? "").replace(" (optional)", "");
}
function byLetter(words: readonly string[]) {
	return Array.sort(words, Order.String);
}

// The forms in which a field is missing or stands twice.
export function wrongForms() {
	const all = [...document.querySelectorAll<HTMLElement>("section")];
	const wrong = all.flatMap((section) => {
		const labels = [...section.querySelectorAll(".kit-label, legend")].filter((each) => each.querySelector(".kit-label") === null).map(wordsOf);
		const hand = section.dataset.hand ?? "";
		const heading = ["city", "street"].every((place) => hand.includes(place)) ? [] : ["Address"];
		return Equal.equals(byLetter(labels), byLetter([...heading, ...Object.values(WORDS)])) ? [] : [{ hand, labels }];
	});
	return { drawn: all.map(({ dataset }) => dataset.hand), wrong };
}
export const EVERY_HAND = ALL.flatMap((hand) => [hand.join(" "), hand.join(" ")]);
