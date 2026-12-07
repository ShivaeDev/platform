import type { ReactNode } from "react";

export function UserCell({ label, children }: { readonly label: string; readonly children: ReactNode }) {
	return (
		<td className="block min-w-0 p-3 wrap-anywhere sm:table-cell sm:wrap-normal">
			<span className="block font-medium sm:hidden">{label}</span>
			<div>{children}</div>
		</td>
	);
}
