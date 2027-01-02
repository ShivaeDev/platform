import { Effect } from "effect";
import { openPage, partOf } from "#test/openPage.ts";

const PAGE = `<main>
	<label>Name <input name="name"></label>
	<label>Password <input type="password"></label>
	<label>Due date <input type="date"></label>
	<label>Start time <input type="time"></label>
	<button type="button">Help</button>
	<output aria-label="Focus">Outside</output>
	<output aria-label="Keys">None</output>
	<output aria-label="Pointer">Away</output>
	<output aria-label="Hover">Away</output>
	<label>Window seat <input type="checkbox"></label>
	<select aria-label="Destination"><option value="lon">London</option><option label="Paris" value="par">Paris, France</option></select>
	<select aria-label="Archived destination" disabled><option value="rom">Rome</option></select>
</main>`;

export const interactionPage = Effect.gen(function* () {
	const page = yield* openPage(PAGE);
	const keys: string[] = [];
	function show(readout: string, text: string) {
		partOf(page, `[aria-label="${readout}"]`).textContent = text;
	}
	function pressed(direction: string, event: KeyboardEvent) {
		keys.push(`${direction} ${event.key}${event.ctrlKey ? " with Control" : ""}`);
		show("Keys", keys.join(", "));
	}
	for (const field of page.querySelectorAll<HTMLInputElement>("label > input:not([type=checkbox])")) {
		field.addEventListener("focus", () => show("Focus", field.labels?.[0]?.textContent?.trim() ?? ""));
		field.addEventListener("blur", () => show("Focus", "Outside"));
		field.addEventListener("keydown", (event) => pressed("down", event));
		field.addEventListener("keyup", (event) => pressed("up", event));
	}
	const help = partOf(page, "button");
	help.addEventListener("mouseenter", () => show("Hover", "Mouse"));
	help.addEventListener("pointerenter", (event) => show("Pointer", event.pointerType));
	return page;
});
