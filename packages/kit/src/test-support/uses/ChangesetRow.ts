// Meander, cms/src/client/components/ChangesetRowActions.tsx. A menu at the end of a row, whose item asks before it does something.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { EllipsisIcon } from "@shivaedev/icon/EllipsisIcon.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { IconButton } from "#IconButton.ts";
import { Menu } from "#Menu.ts";
import { api } from "#test/uses/api.ts";

interface Changeset {
	readonly edits: number;
	readonly id: string;
	readonly open: boolean;
	readonly title: string;
}

export function ChangesetRow<M>(h: Html.H<M>, { edits, id, open, title }: Changeset) {
	return h.div(
		h.span(title),
		Menu(h, { button: IconButton(h, `Actions for ${title}`, { icon: EllipsisIcon }) }, [
			Button(h, "Discard", {
				asks: { description: `“${title}” and its ${edits} edits are gone for good.`, title: "Discard changeset?" },
				disabled: !open,
				icon: TrashIcon,
				runs: send(api.changesets.discard, { id }),
				variant: "destructive",
			}),
		]),
	);
}
