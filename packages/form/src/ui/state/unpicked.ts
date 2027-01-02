import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Drawn } from "#ui/state/Drawn.ts";
import { isIn, lostChoices } from "#ui/state/offered.ts";

export const PICK_AGAIN = "Pick again";

// A pick is told as gone also where the field may be empty: nobody would notice that nothing was sent in its place.
function isGone(pick: unknown, left: unknown) {
	return pick !== undefined && !Array.isArray(pick) && !Equal.equals(pick, left);
}

// What the page filled in may be something that it does not offer, and nobody has seen that.
function isStrange(among: readonly unknown[], saved: unknown, left: unknown) {
	const held = [left].flat().filter((each) => each !== undefined && each !== null && each !== "");
	return among.length > 0 && held.some((each) => !(isIn(among, each) || isIn([saved].flat(), each)));
}

export function unpicked(drawn: Drawn, typed: Values, untouched: Values, drafts: Values) {
	const lost = lostChoices(typed, drawn, untouched);
	return Object.fromEntries(
		[...drawn.offers].flatMap(([path, { among, must }]) => {
			if (path in lost || isGone(typed[path], drafts[path]) || isStrange(among, untouched[path], drafts[path])) {
				return [[path, PICK_AGAIN]];
			}
			return must && drafts[path] === "" && !among.includes("") ? [[path, "Pick one"]] : [];
		}),
	);
}
