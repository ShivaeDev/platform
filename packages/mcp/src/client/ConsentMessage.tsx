import type { ReactNode } from "react";

export function ConsentHeading({ children }: { readonly children: ReactNode }) {
	return <h1 style={{ fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.25, margin: 0 }}>{children}</h1>;
}

export function ConsentMessage({ children, title }: { readonly children: ReactNode; readonly title: string }) {
	return (
		<>
			<ConsentHeading>{title}</ConsentHeading>
			<p style={{ margin: 0 }}>{children}</p>
		</>
	);
}
