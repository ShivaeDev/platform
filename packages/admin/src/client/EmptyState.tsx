import type { ReactNode } from "react";

export function EmptyState({ children, title }: { readonly children?: ReactNode; readonly title: string }) {
	return (
		<div className="rounded-lg border border-dashed px-6 py-12 text-center text-balance">
			<p className="font-medium">{title}</p>
			<p className="text-muted-foreground mt-1 text-sm">{children}</p>
		</div>
	);
}
