import type { CSSProperties } from "react";

// An app compiles Tailwind classes from its own files and the ready admin pages only, so these pages carry their style themselves.
export const pageLook = {
	button: {
		border: "1px solid var(--border)",
		borderRadius: "0.375rem",
		cursor: "pointer",
		font: "inherit",
		fontWeight: 500,
		minHeight: "2.75rem",
		padding: "0.5rem 1rem",
	},
	input: {
		background: "var(--background)",
		border: "1px solid var(--border)",
		borderRadius: "0.375rem",
		boxSizing: "border-box",
		flex: "1 1 12rem",
		font: "inherit",
		minHeight: "2.75rem",
		minWidth: 0,
		padding: "0.5rem 0.75rem",
	},
	list: { listStyle: "none", margin: 0, padding: 0 },
	muted: { color: "var(--muted-foreground)", fontSize: "0.875rem" },
	name: { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
} as const satisfies Record<string, CSSProperties>;
