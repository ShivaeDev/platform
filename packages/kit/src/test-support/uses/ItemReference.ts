// Meander, cms/src/client/components/NullableRefComboboxField.tsx. An entry by its name or its slug, or none. A deleted one stays to be seen.
import type { Html } from "effect/ui/html";
import { Combobox } from "#Combobox.ts";

interface ReferenceOptions<M> {
	readonly items: readonly { readonly slug: string; readonly title: string }[];
	readonly onPick: (slug: string | null) => M;
	readonly slug: string | null;
}

export function ItemReference<M>(h: Html.H<M>, { items, onPick, slug }: ReferenceOptions<M>) {
	return Combobox(h, "Required item", [[null, "No item"], ...items.map(({ slug: each, title }) => [each, title, each] as const)], {
		onPick,
		value: slug,
	});
}
