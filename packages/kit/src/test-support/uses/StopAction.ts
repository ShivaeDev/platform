// Meander, game/components/LoopPanel/CancelCurrentButton.tsx. Meander has about 40 tooltips, and most repeat the name of an icon button.
import type { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { IconButton } from "#IconButton.ts";

export function StopAction<M>(h: Html.H<M>, { current, onStop }: { readonly current: string | null; readonly onStop: (id: string) => M }) {
	return IconButton(h, "Cancel current action", { disabled: current === null, icon: TrashIcon, variant: "outline" }).on("click", () =>
		current === null ? undefined : onStop(current),
	);
}
