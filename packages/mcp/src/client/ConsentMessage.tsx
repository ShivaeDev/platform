import type { ReactNode } from "react";
import { PageHeading } from "#client/PageHeading.tsx";

export function ConsentMessage({ children, title }: { readonly children: ReactNode; readonly title: string }) {
	return (
		<>
			<PageHeading>{title}</PageHeading>
			<p style={{ margin: 0 }}>{children}</p>
		</>
	);
}
