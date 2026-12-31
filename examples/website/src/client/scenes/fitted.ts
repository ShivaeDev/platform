import type { Html } from "effect/ui/html";

const LETTER = 0.6;
const LEAST = 10;

interface Fit {
	readonly room: number;
	readonly size: number;
}

// Makes long words smaller, and cuts them only when nothing else helps. A letter is about as wide as six tenths of its size.
function sized(words: string, { room, size }: Fit) {
	const fitting = Math.max(LEAST, Math.min(size, room / (words.length * LETTER)));
	const most = Math.floor(room / (LEAST * LETTER));
	return { size: Math.round(fitting * 10) / 10, words: words.length > most ? `${words.slice(0, most - 1).trimEnd()}…` : words };
}

export function fitted<M>(h: Html.H<M>, words: string, how: Fit) {
	const fits = sized(words, how);
	return h.svgText.attr("font-size", `${fits.size}`).children(fits.words);
}
