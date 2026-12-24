import type { ReactNode } from "react";

export function Figures({ children }: { readonly children: ReactNode }) {
	return <dl className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">{children}</dl>;
}

export function Figure({ label, value }: { readonly label: string; readonly value: number | string }) {
	return (
		<div className="bg-card min-w-0 rounded-lg border px-4 py-3 wrap-anywhere last:odd:col-span-2 sm:last:odd:col-span-1">
			<dt className="text-muted-foreground text-sm">{label}</dt>
			<dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
		</div>
	);
}
