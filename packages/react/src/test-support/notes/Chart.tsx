import { bars } from "#test/notes/bars.ts";

export function Chart({ text }: { readonly text: string }) {
	const drawn = bars(text);
	if (drawn === undefined) {
		return null;
	}
	return <figure aria-label="Chart">{drawn}</figure>;
}
