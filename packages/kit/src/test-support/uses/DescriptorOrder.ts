// Meander, cms/src/client/components/DragReorderDescriptorList.tsx and DragReorderRow.tsx. Every drop is saved into the open changeset.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Badge } from "#Badge.ts";
import { ListLink } from "#ListLink.ts";
import { SortableList } from "#SortableList.ts";
import { api } from "#test/uses/api.ts";

interface Entry {
	readonly caption: string;
	readonly edited: boolean;
	readonly slug: string;
	readonly title: string;
}

export function DescriptorOrder<M>(h: Html.H<M>, { changeset, entries }: { readonly changeset: string | null; readonly entries: readonly Entry[] }) {
	return SortableList(
		h,
		"Regions",
		entries,
		{
			disabled: changeset === null && "Open a changeset to change the order",
			id: ({ slug }) => slug,
			name: ({ title }) => title,
			runs: (sorted) => send(api.descriptors.reorder, { slugs: sorted.map(({ slug }) => slug) }),
		},
		({ caption, edited, slug, title }, at) => [
			ListLink(h, title, { hint: caption, href: `/regions/${slug}`, value: `${at + 1}` }),
			edited && Badge(h, "Edited"),
		],
	);
}
