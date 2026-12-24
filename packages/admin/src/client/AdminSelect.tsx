import type { ComponentProps } from "react";

export function AdminSelect(props: ComponentProps<"select">) {
	return (
		<select
			className="bg-card min-h-10 w-full max-w-full min-w-0 rounded-md border px-2 text-sm disabled:opacity-50 sm:min-h-9 sm:w-auto"
			{...props}
		/>
	);
}
