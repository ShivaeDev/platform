import type { Html } from "effect/ui/html";

export const PAGE_HEADING = { fontSize: "1.5rem", fontWeight: "600", lineHeight: "1.25", margin: "0" } as const;
export const SECTION_HEADING = { fontSize: "1rem", fontWeight: "600", margin: "0" } as const;

// The pages stand in apps that take every look from a heading and a margin, as Tailwind does, and they bring no stylesheet.
export function pageColumn<M>(h: Html.H<M>, width: string) {
	return h.main.style({
		boxSizing: "border-box",
		margin: "0 auto",
		maxWidth: width,
		overflowWrap: "anywhere",
		padding: "3rem 1rem",
		width: "100%",
	});
}
