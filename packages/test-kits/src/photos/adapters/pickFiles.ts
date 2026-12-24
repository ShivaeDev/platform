import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDialogs } from "@shivaedev/test-story/server/screenDialogs.ts";

function photoField(label: string | undefined) {
	const shown = screenDialogs(document.body).at(-1) ?? document.body;
	const fields = [...shown.querySelectorAll<HTMLInputElement>('input[type="file"]')].filter(
		(input) => !input.disabled && (label === undefined || [...(input.labels ?? [])].some((words) => words.textContent.trim() === label)),
	);
	const [field] = fields;
	if (field === undefined || fields.length > 1) {
		throw new Error(
			`${fields.length} photo fields${label === undefined ? "" : ` with the label "${label}"`} are on the page or in its open dialog; it takes one.\nhelp: Open the dialog first, or pass the words of the field's label.`,
		);
	}
	return field;
}

export function pickFiles(photos: readonly Uint8Array<ArrayBuffer>[], label?: string) {
	const files = photos.map((photo, at) => new File([photo], `photo-${at + 1}.jpg`, { type: "image/jpeg" }));
	return Effect.promise(() =>
		reactAct(() =>
			Promise.try(() => {
				const field = photoField(label);
				Object.defineProperty(field, "files", { configurable: true, value: files });
				field.dispatchEvent(new Event("change", { bubbles: true }));
			}),
		),
	);
}
