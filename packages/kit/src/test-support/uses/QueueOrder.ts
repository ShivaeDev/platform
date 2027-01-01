// Meander, the game's ActionsPanel/QueueGroups.tsx. The order is the page's, the rows have buttons, and a running queue stays as it is.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { MinusIcon } from "@shivaedev/icon/MinusIcon.ts";
import { PlusIcon } from "@shivaedev/icon/PlusIcon.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { IconButton } from "#IconButton.ts";
import { SortableList } from "#SortableList.ts";
import { api } from "#test/uses/api.ts";

interface Action {
	readonly count: number;
	readonly id: string;
	readonly name: string;
}

interface QueueOptions<M> {
	readonly items: readonly Action[];
	readonly onSort: (sorted: readonly Action[]) => M;
	readonly running: boolean;
}

export function QueueOrder<M>(h: Html.H<M>, { items, onSort, running }: QueueOptions<M>) {
	return SortableList(
		h,
		"Queue",
		items,
		{ disabled: running && "Pause to reorder", id: ({ id }) => id, name: ({ name }) => name, onPick: onSort },
		({ count, id, name }) => [
			h.span(`${count} × ${name}`),
			IconButton(h, `One less ${name}`, { disabled: count === 1, icon: MinusIcon, runs: send(api.queue.add, { count: -1, id }) }),
			IconButton(h, `One more ${name}`, { icon: PlusIcon, runs: send(api.queue.add, { count: 1, id }) }),
			IconButton(h, `Remove ${name}`, { icon: TrashIcon, runs: send(api.queue.remove, { id }) }),
		],
	);
}
