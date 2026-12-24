import { createElement, type ReactNode } from "react";

export function EmptyState({ children, title }: { readonly children?: ReactNode; readonly title: string }) {
	return createElement(
		"div",
		{ className: "rounded-lg border border-dashed px-6 py-12 text-center text-balance" },
		createElement("p", { className: "font-medium" }, title),
		createElement("p", { className: "text-muted-foreground mt-1 text-sm" }, children),
	);
}
