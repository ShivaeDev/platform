import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Dialog as HeadlessDialog } from "effect/ui/kit";
import { openMethod } from "#openMethod.ts";
import { closablePanel, type PanelOptions } from "#panel.ts";

export function Dialog<M, const C extends View.Children<M>>(h: Html.H<M>, options: PanelOptions<M, C>) {
	return HeadlessDialog(h, {
		key: options.key,
		onEmit: {
			RequestedClose: () => (options.busy ? undefined : options.onClose),
			RequestedOpen: () => undefined,
			Settled: () => undefined,
		},
		props: { open: options.open, openMethod: openMethod() },
		view: (parts) => closablePanel(h, parts, { ...options, look: "kit-dialog" }),
	});
}
