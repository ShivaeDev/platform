import { computeAccessibleName, getRole } from "dom-accessibility-api";
import { screenStyles } from "#server/screenStyles.ts";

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
	return screenStyles().isRendered(found);
}
