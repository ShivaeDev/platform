import type { Html } from "effect/ui/html";
import type { AlertDialogParts } from "effect/ui/kit/AlertDialog";
import type { AskedQuestion } from "#holding/Press.ts";
import { type PanelParts, panelFrame, panelHeader } from "#opening/panelFrame.ts";
import { plainButton } from "#plainButton.ts";

interface Asking<M> {
	readonly failed: string | undefined;
	readonly running: boolean;
	readonly yes: M;
}

export function questionPanel<M>(
	h: Html.H<M>,
	parts: PanelParts & Pick<AlertDialogParts, "initialFocus">,
	{ cancel = "Cancel", confirm, destructive = true, words, ...header }: AskedQuestion,
	{ failed, running, yes }: Asking<M>,
) {
	const waiting = running ? "true" : undefined;
	return panelFrame(h, parts, {
		children: () => [
			panelHeader(h, parts, header),
			h.div.class("kit-popup-content").children(
				failed !== undefined && h.p.class("kit-error").attr("role", "alert").children(failed),
				h.div.class("kit-actions").children(
					parts
						.close(parts.initialFocus(plainButton(h, { variant: "outline" })))
						.attr("aria-disabled", waiting)
						.children(cancel),
					plainButton(h, { variant: destructive ? "destructive" : "default" })
						.attrs({ "aria-busy": waiting, "aria-disabled": waiting })
						.on("click", yes)
						.children(confirm ?? words),
				),
			),
		],
		look: "kit-question",
	});
}
