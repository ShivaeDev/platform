import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

export function isIn(among: readonly unknown[], value: unknown) {
	return among.some((each) => Equal.equals(each, value));
}

// What a record holds stays although the page does not offer it, such as an archived exercise. It goes when the page would offer it for the record
// as it was saved, because then something that somebody typed took it away: another word has other meanings. With
// nothing typed nobody has. Where the server was asked something else for the record as it was saved, its value answers that other question, also
// while nobody knows yet what was offered then.
function wasOffered({ asksAtFirst, atFirst, offers }: Drawn, path: string, value: unknown) {
	const before = atFirst.get(path) ?? asksAtFirst.get(path);
	return before !== undefined && (!Equal.equals(before.query, offers.get(path)?.query) || ("among" in before && isIn(before.among, value)));
}

function isNothing(value: unknown) {
	return value === undefined || value === null || value === "";
}

export function lostChoices(typed: Values, drawn: Drawn, untouched: Values): Values {
	if (Object.keys(typed).length === 0) {
		return {};
	}
	return Object.fromEntries(
		[...drawn.offers].flatMap(([path, { among }]) => {
			const isLost = [untouched[path]].flat().some((saved) => !(isNothing(saved) || isIn(among, saved)) && wasOffered(drawn, path, saved));
			return !(path in typed) && isLost ? [[path, untouched[path]]] : [];
		}),
	);
}

// A choice that the page no longer offers, such as a deleted exercise, is not one that somebody can have picked. She picks again, because the one
// from before her pick is not what she wanted.
export function stillOffered(typed: Values, drawn: Drawn, untouched: Values): Values {
	const { offers } = drawn;
	return Object.fromEntries(
		Object.entries({ ...lostChoices(typed, drawn, untouched), ...typed }).flatMap(([path, draft]) => {
			const offer = offers.get(path);
			if (offer === undefined) {
				return [[path, draft]];
			}
			const { among, none } = offer;
			function stands(value: unknown) {
				return isIn(among, value) || (isIn([untouched[path]].flat(), value) && !wasOffered(drawn, path, value));
			}
			if (Array.isArray(draft)) {
				return [[path, draft.filter(stands)]];
			}
			return [[path, stands(draft) ? draft : none]];
		}),
	);
}
