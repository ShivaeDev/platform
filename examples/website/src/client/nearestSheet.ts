function away(part: Element, { clientX, clientY }: MouseEvent) {
	const { bottom, left, right, top } = part.getBoundingClientRect();
	return Math.hypot(Math.max(left - clientX, 0, clientX - right), Math.max(top - clientY, 0, clientY - bottom));
}

// The margins of the page belong to the sheet next to them.
export function nearestSheet(wall: Element, event: MouseEvent) {
	const parts = [...wall.querySelectorAll<HTMLElement>(".part:not(.flipped)")];
	return parts.toSorted((one, other) => away(one, event) - away(other, event))[0];
}
