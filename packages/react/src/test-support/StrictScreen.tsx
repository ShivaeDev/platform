import { type ReactNode, StrictMode } from "react";

export function StrictScreen({ children, strict }: { readonly children: ReactNode; readonly strict: boolean }) {
	if (!strict) {
		return children;
	}
	return <StrictMode>{children}</StrictMode>;
}
