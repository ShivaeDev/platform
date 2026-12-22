import type { ReactNode } from "react";

export function Given({ children, when }: { readonly children: ReactNode; readonly when: boolean }): ReactNode {
	if (!when) {
		return null;
	}
	return children;
}
