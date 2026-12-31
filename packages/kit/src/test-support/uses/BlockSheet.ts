// Marginalia, calendar/client/coach/BlockSheet.tsx. A sheet about one thing of a list, which the page opens and closes. Marginalia has 57 sheets.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { api } from "#test/uses/api.ts";

interface Blocked<M> {
	readonly block: { readonly id: string; readonly title: string; readonly when: string };
	readonly booked: readonly string[];
	readonly onClose: M;
}

export function BlockSheet<M>(h: Html.H<M>, { block: { id, title, when }, booked, onClose }: Blocked<M>) {
	return Dialog(h, title || "Blocked", { description: when, onClose }, (close) => [
		booked.length > 0 && h.p(`Booked in this time: ${booked.join(", ")}`),
		Button(h, "Remove block", { asks: false, icon: TrashIcon, onDone: close, runs: send(api.calendar.unblock, { id }), variant: "destructive" }),
	]);
}
