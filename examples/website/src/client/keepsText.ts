// Chalk and wiper are dragged over the words of the page, which must not get selected on the way.
export function keepsText(wall: Element, signal: AbortSignal) {
	wall.addEventListener(
		"selectstart",
		(event) => {
			if (!(event.target instanceof HTMLInputElement)) {
				event.preventDefault();
			}
		},
		{ signal },
	);
}
