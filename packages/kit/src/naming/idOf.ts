import type { Html } from "effect/ui/html";
import { perDrawing } from "#adapters/perDrawing.ts";
import { placeNow } from "#naming/drawnIn.ts";

const counts = perDrawing(() => new Map<string, number>());

// An id for a field, a group or a card: its words, and a number among those that are equal. It holds no state, so it may change.
export function idOf<M>(h: Html.H<M>, kind: string, words: string) {
	const counted = counts(h);
	const text = `${placeNow()} ${words}`.trim();
	const count = counted.get(`${kind} ${text}`) ?? 0;
	counted.set(`${kind} ${text}`, count + 1);
	return h.id(kind, count === 0 ? text : `${text}.${count}`);
}
