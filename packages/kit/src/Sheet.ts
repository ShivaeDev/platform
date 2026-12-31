import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Drawer } from "effect/ui/kit";
import { openMethod } from "#openMethod.ts";
import { closablePanel, type PanelOptions } from "#panel.ts";

export interface SheetOptions<M, C> extends PanelOptions<M, C> {
	readonly from?: "bottom" | "left" | undefined;
}

export function Sheet<M, const C extends View.Children<M>>(h: Html.H<M>, { from = "bottom", ...options }: SheetOptions<M, C>) {
	return Drawer(h, {
		key: options.key,
		onEmit: {
			RequestedClose: () => (options.busy ? undefined : options.onClose),
			RequestedOpen: () => undefined,
			Settled: () => undefined,
			Snapped: () => undefined,
		},
		props: { open: options.open, openMethod: openMethod(), swipeDirection: from === "bottom" ? "down" : "left", virtualKeyboard: true },
		view: (parts) => closablePanel(h, parts, { ...options, look: `kit-sheet kit-sheet-${from}` }),
	});
}
