// Meander, game/components/ActionsPanel/ClearQueueButton.tsx. An icon button that says what it does or why it cannot, and asks unless the
// person switched the questions off.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { IconButton } from "#IconButton.ts";
import { api } from "#test/uses/api.ts";

export function ClearQueue<M>(h: Html.H<M>, { asks, ended }: { readonly asks: boolean; readonly ended: boolean }) {
	return IconButton(h, "Clear entire queue", {
		asks: asks && { confirm: "Clear queue", description: "Removes every queued action. Progress on them is kept.", title: "Clear queue?" },
		disabled: ended && "Run ended, so nothing changes anymore",
		icon: TrashIcon,
		runs: send(api.queue.clear, {}),
	});
}
