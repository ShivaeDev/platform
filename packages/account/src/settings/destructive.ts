import type { Html } from "effect/ui/html";

// A form draws its save button in the page's main color. What cannot be undone looks like kit's destructive button, which stays quieter than the page's own.
export function destructive<M>(h: Html.H<M>) {
	return h.div.style({ "--primary": "color-mix(in oklab, var(--destructive) 20%, transparent)", "--primary-foreground": "var(--destructive)" });
}
