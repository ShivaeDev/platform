// Meander, cms/src/client/components/loose-ends/SourcesField.tsx. Several entries by their name or slug, as chips. A deleted one stays to be seen.
import type { Html } from "effect/ui/html";
import { Combobox } from "#Combobox.ts";

interface SourcesOptions<M> {
	readonly items: readonly { readonly slug: string; readonly title: string }[];
	readonly onPick: (slugs: readonly string[]) => M;
	readonly slugs: readonly string[];
}

export function Sources<M>(h: Html.H<M>, { items, onPick, slugs }: SourcesOptions<M>) {
	return Combobox(
		h,
		"Where it comes from",
		items.map(({ slug, title }) => [slug, title, slug]),
		{ hint: "The lines or things in the game that opened it", onPick, value: slugs },
	);
}
