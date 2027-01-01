function distanceToPointer(sheet: Element, { clientX, clientY }: MouseEvent) {
	const { bottom, left, right, top } = sheet.getBoundingClientRect();
	return Math.hypot(Math.max(left - clientX, 0, clientX - right), Math.max(top - clientY, 0, clientY - bottom));
}

// The page is divided into sheets with margins between them. Chalk in a margin belongs to the sheet that is closest.
export function nearestSheet(chalkboard: Element, event: MouseEvent) {
	const sheets = [...chalkboard.querySelectorAll<HTMLElement>(".chalk-sheet")];
	return sheets.toSorted((first, second) => distanceToPointer(first, event) - distanceToPointer(second, event))[0];
}
