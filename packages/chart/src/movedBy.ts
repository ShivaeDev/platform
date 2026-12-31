interface Key {
	readonly alt: boolean;
	readonly ctrl: boolean;
	readonly key: string;
	readonly meta: boolean;
}

// As in every slider, up goes on. Where rows lie below each other, up is the row above.
function movesOf(sideways: boolean, last: number): Readonly<Record<string, (row: number) => number>> {
	const up = sideways ? -1 : 1;
	const page = Math.max(1, Math.round(last / 10));
	return {
		ArrowDown: (row) => row - up,
		ArrowLeft: (row) => row - 1,
		ArrowRight: (row) => row + 1,
		ArrowUp: (row) => row + up,
		End: () => last,
		Home: () => 0,
		PageDown: (row) => row - up * page,
		PageUp: (row) => row + up * page,
	};
}

// The row that a key leads to, or nothing. Alt with an arrow goes back in the browser.
export function movedBy({ alt, ctrl, key, meta }: Key, row: number, { last, sideways }: { readonly last: number; readonly sideways: boolean }) {
	const next = alt || ctrl || meta || last < 0 ? undefined : movesOf(sideways, last)[key]?.(row);
	return next === undefined ? undefined : Math.min(Math.max(next, 0), last);
}
