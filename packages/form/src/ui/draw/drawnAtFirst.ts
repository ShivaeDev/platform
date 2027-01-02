import { Equal } from "effect";
import { type Drawn, nothingDrawn } from "#ui/state/Drawn.ts";

// Drawn for the record as it was saved, to know whether a saved choice that is missing now was offered then.
export function drawnAtFirst(
	drawn: Drawn,
	{ dirty, savedAt }: { readonly dirty: boolean; readonly savedAt: (path: string) => unknown },
	drawAs: (as: Drawn) => unknown,
): Drawn {
	const all =
		drawn.asks.size === 0
		&& [...drawn.offers].every(([path, { among }]) =>
			[savedAt(path)]
				.flat()
				.every((saved) => saved === undefined || saved === null || saved === "" || among.some((each) => Equal.equals(each, saved))),
		);
	const then = nothingDrawn();
	if (all) {
		return then;
	}
	// Where nothing has changed, this drawing is that one.
	if (!dirty) {
		return { ...then, asks: new Map(drawn.asks), offers: new Map(drawn.offers) };
	}
	drawAs(then);
	return then;
}
