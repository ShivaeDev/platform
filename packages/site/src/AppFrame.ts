import { createElement } from "react";

// It lies over the page and has a hole where the app shows, so the window still scrolls and what the app fixes to an edge still works.
export function AppFrame({ className }: { readonly className?: string }) {
	return createElement("div", { className, "data-site": "frame" });
}
