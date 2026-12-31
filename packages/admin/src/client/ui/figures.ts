import type { Html } from "effect/ui/html";

// The numbers that a page starts with, each in a box below its name.
export function figures<M>(h: Html.H<M>, entries: readonly (readonly [string, number | string])[]) {
	return h.dl.class("grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]").children(
		...entries.map(([name, value]) =>
			h.div
				.key(name)
				.class("bg-card min-w-0 rounded-lg border px-4 py-3 wrap-anywhere last:odd:col-span-2 sm:last:odd:col-span-1")
				.children(
					h.dt.class("text-muted-foreground text-sm").children(name),
					h.dd.class("mt-1 text-2xl font-semibold tracking-tight tabular-nums").children(`${value}`),
				),
		),
	);
}
