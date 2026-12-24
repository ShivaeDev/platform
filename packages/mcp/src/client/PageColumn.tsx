import type { ReactNode } from "react";

export function PageColumn({ children }: { readonly children: ReactNode }) {
	return (
		<main
			style={{
				boxSizing: "border-box",
				display: "grid",
				gap: "1.25rem",
				gridTemplateColumns: "minmax(0, 1fr)",
				margin: "0 auto",
				maxWidth: "28rem",
				overflowWrap: "anywhere",
				padding: "3rem 1rem",
				width: "100%",
			}}
		>
			{children}
		</main>
	);
}
