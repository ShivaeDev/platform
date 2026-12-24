import { createElement, type ReactNode } from "react";
import { DataPanel } from "#client/account/DataPanel.tsx";

// A copy of what the application holds about the signed-in person, and the deletion of the account. The children say what goes with it.
export function DataSection({ children }: { readonly children: ReactNode }): ReactNode {
	return createElement(DataPanel, null, children);
}
