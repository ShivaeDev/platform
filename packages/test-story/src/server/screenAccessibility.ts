import { computeAccessibleName, getRole } from "dom-accessibility-api";

export function accessibility(element: Element) {
	return { name: computeAccessibleName(element), role: getRole(element) };
}

// A field shows its error through aria-errormessage only while it is invalid; otherwise the error is part of its description.
export function fieldErrorElements(field: Element) {
	const ids = field.getAttribute("aria-invalid") === "true" ? (field.getAttribute("aria-errormessage") ?? "") : "";
	return ids
		.split(/\s+/u)
		.flatMap((id) => {
			const found = id === "" ? null : field.ownerDocument.getElementById(id);
			return found === null ? [] : [found];
		})
		.filter(isRendered);
}

export function isRendered(found: HTMLElement) {
	const visibility = getComputedStyle(found).visibility;
	if (visibility === "hidden" || visibility === "collapse") {
		return false;
	}
	for (let ancestor: HTMLElement | null = found; ancestor; ancestor = ancestor.parentElement) {
		const style = getComputedStyle(ancestor);
		if (ancestor.hidden || style.display === "none" || style.contentVisibility === "hidden") {
			return false;
		}
	}
	return true;
}
