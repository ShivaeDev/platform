import type { ReactNode } from "react";

// On a phone each row is a block that names its values, because the headings have no room there.
export function AdminTable({
	caption,
	children,
	headings,
}: {
	readonly caption: string;
	readonly children: ReactNode;
	readonly headings: readonly string[];
}) {
	return (
		<div className="bg-card overflow-x-auto rounded-lg border">
			<table className="block w-full text-left text-sm sm:table">
				<caption className="sr-only">{caption}</caption>
				<thead className="hidden border-b sm:table-header-group">
					<Headings names={headings} />
				</thead>
				<tbody className="block divide-y sm:table-row-group">{children}</tbody>
			</table>
		</div>
	);
}

function Headings({ names }: { readonly names: readonly string[] }) {
	return (
		<tr>
			{names.map((name) => (
				<th className="text-muted-foreground px-4 py-2.5 text-xs font-medium whitespace-nowrap" key={name} scope="col">
					{name}
				</th>
			))}
		</tr>
	);
}

export function AdminRow({ children }: { readonly children: ReactNode }) {
	return <tr className="block py-2 sm:table-row sm:py-0">{children}</tr>;
}

export function AdminCell({ children, label, span }: { readonly children: ReactNode; readonly label: string; readonly span?: number }) {
	return (
		<td
			className="grid min-w-0 grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-3 px-4 py-1.5 sm:table-cell sm:py-3 sm:align-middle"
			colSpan={span}
		>
			<span className="text-muted-foreground sm:hidden">{label}</span>
			<div className="min-w-0 wrap-anywhere sm:wrap-normal">{children}</div>
		</td>
	);
}
