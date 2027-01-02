import { Equal } from "effect";
import { type Drawn, nothingDrawn } from "#ui/state/Drawn.ts";

// Drawn for the record as it was saved, to know whether a saved choice that is missing now was offered then.
export function offersAtFirst(drawn: Drawn, savedAt: (path: string) => unknown, drawAs: (as: Drawn) => unknown): Drawn["offers"] {
	const all = [...drawn.offers].every(([path, { among }]) =>
		[savedAt(path)].flat().every((saved) => saved === undefined || saved === null || saved === "" || among.some((each) => Equal.equals(each, saved))),
	);
	const then = nothingDrawn();
	if (!all) {
		drawAs(then);
	}
	return then.offers;
}
