// Computed styles are slow, so one look at a whole screen asks for the style of each element once.
export function screenStyles() {
	const styles = new Map<Element, CSSStyleDeclaration>();
	const places = new Map<Element, boolean>();
	function styleOf(element: Element) {
		const style = styles.get(element) ?? getComputedStyle(element);
		styles.set(element, style);
		return style;
	}
	function hasPlace(element: HTMLElement): boolean {
		const known = places.get(element);
		if (known !== undefined) {
			return known;
		}
		const { contentVisibility, display } = styleOf(element);
		const gone = element.hidden || display === "none" || contentVisibility === "hidden";
		const place = !gone && (element.parentElement === null || hasPlace(element.parentElement));
		places.set(element, place);
		return place;
	}
	function isRendered(element: HTMLElement) {
		const { visibility } = styleOf(element);
		return visibility !== "hidden" && visibility !== "collapse" && hasPlace(element);
	}
	return { isRendered, styleOf };
}

export type ScreenStyles = ReturnType<typeof screenStyles>;
