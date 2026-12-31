import type { Html } from "effect/ui/html";
import { AlertDialog } from "effect/ui/kit";
import { Actions } from "#Actions.ts";
import { Button } from "#Button.ts";
import { openMethod } from "#openMethod.ts";
import { panelFrame, panelHeader } from "#panel.ts";

export interface ConfirmOptions<M> {
	readonly busy?: boolean | undefined;
	readonly cancel?: string | undefined;
	readonly confirm: string;
	readonly description: string;
	readonly destructive?: boolean | undefined;
	readonly error?: string | undefined;
	readonly key?: string | undefined;
	readonly onCancel: M;
	readonly onConfirm: M;
	readonly open: boolean;
	readonly title: string;
}

export function Confirm<M>(h: Html.H<M>, options: ConfirmOptions<M>) {
	const { busy = false } = options;
	return AlertDialog(h, {
		key: options.key,
		onEmit: { RequestedClose: () => (busy ? undefined : options.onCancel), RequestedOpen: () => undefined, Settled: () => undefined },
		props: { open: options.open, openMethod: openMethod() },
		view: (parts) => {
			const waiting = busy ? "true" : undefined;
			const cancel = parts.close(parts.initialFocus(Button(h, { variant: "outline" }))).attr("aria-disabled", waiting);
			const confirm = Button(h, { variant: options.destructive ? "destructive" : "default" })
				.attr("aria-disabled", waiting)
				.on("click", () => (busy ? undefined : options.onConfirm));
			return panelFrame(h, parts, {
				children: () => [
					panelHeader(h, parts, options),
					options.error !== undefined && h.p.class("kit-error").attr("role", "alert").children(options.error),
					Actions(h).children(cancel.children(options.cancel ?? "Cancel"), confirm.children(options.confirm)),
				],
				look: "kit-dialog",
			});
		},
	});
}
