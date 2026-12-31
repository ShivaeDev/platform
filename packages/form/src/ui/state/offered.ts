import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

// A choice that the page no longer offers, such as a deleted exercise, is not one that somebody can have picked.
export function stillOffered(typed: Values, { offers }: Drawn, untouched: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).flatMap(([path, draft]) => {
			const offer = offers.get(path);
			if (offer === undefined) {
				return [[path, draft]];
			}
			const { among } = offer;
			function stands(value: unknown) {
				return [...among, ...[untouched[path]].flat()].some((each) => Equal.equals(each, value));
			}
			if (Array.isArray(draft)) {
				return [[path, draft.filter(stands)]];
			}
			return stands(draft) ? [[path, draft]] : [];
		}),
	);
}

export function unpicked({ offers }: Drawn, drafts: Values) {
	return Object.fromEntries(
		[...offers].flatMap(([path, { among, must }]) => (must && drafts[path] === "" && !among.includes("") ? [[path, "Pick one"]] : [])),
	);
}
