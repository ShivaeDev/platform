import { screenQueries } from "#server/adapters/screenQueries.ts";
import { screenPortals } from "#server/screenPortals.ts";
import { screenStyles } from "#server/screenStyles.ts";
import { screenTextWithout } from "#server/screenText.ts";

// A failure lands in logs that many people read, so a password shows only that something stands in its field.
function written(field: HTMLElement) {
	if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) {
		return field.checked ? "checked" : "not checked";
	}
	if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) || field.value === "") {
		return "(empty)";
	}
	return field.type === "password" ? "(hidden)" : field.value;
}

export function pageState(root: HTMLElement) {
	const styles = screenStyles();
	return {
		fields: screenQueries(() => root, true)
			.query('input:not([type="hidden"]),textarea,select')
			.filter(styles.isRendered)
			.map((field) => `${styles.nameOf(field) || field.tagName.toLowerCase()}: ${written(field)}`),
		text: [root, ...screenPortals(root)]
			.map((part) => screenTextWithout(part, "option", styles).trim())
			.filter((text) => text !== "")
			.join("\n"),
	};
}
