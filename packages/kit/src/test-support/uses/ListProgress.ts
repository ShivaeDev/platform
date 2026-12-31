// Both, items/client/ListProgress.tsx. A thin bar that says how far somebody is. The apps draw about twenty by hand.
import type { Html } from "effect/ui/html";
import { Meter } from "#Meter.ts";

export function ListProgress<M>(h: Html.H<M>, { answered, items }: { readonly answered: number; readonly items: number }) {
	return Meter(h, "Rated so far", { max: items, says: `${answered} of ${items} rated`, value: answered });
}
