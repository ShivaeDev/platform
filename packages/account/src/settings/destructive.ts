import type { Html } from "effect/ui/html";

// A form draws its save button in the page's main color. What cannot be undone has the color of a warning.
export function destructive<M>(h: Html.H<M>) {
	return h.div.style({ "--primary": "var(--destructive)", "--primary-foreground": "var(--background)" });
}
