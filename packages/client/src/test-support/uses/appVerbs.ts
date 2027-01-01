import { Effect } from "effect";
import { phone } from "#test/uses/Taps.ts";

const crash = { onDone: false, queries: false, rejections: false, says: false, starts: false, view: false };
type Place = keyof typeof crash;

export function crashes(where: Place) {
	if (crash[where]) {
		throw new Error(`crashed in ${where}`);
	}
}

export const appVerbs = {
	// Since this was asked last.
	countsTaps: () =>
		Effect.sync(() => {
			const { taps } = phone;
			phone.taps = 0;
			return taps;
		}),
	crashesIn: (where: Place) => Effect.sync(() => Object.assign(crash, { [where]: true })),
	isRepaired: () =>
		Effect.sync(() => Object.assign(crash, { onDone: false, queries: false, rejections: false, says: false, starts: false, view: false })),
};
