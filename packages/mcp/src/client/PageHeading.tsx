import type { ReactNode } from "react";

export function PageHeading({ children }: { readonly children: ReactNode }) {
	return <h1 style={{ fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.25, margin: 0 }}>{children}</h1>;
}
