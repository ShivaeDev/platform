// Meander, the game's PlanShell/meal-plan/NeedSection.tsx. What stands below the divider is saved for later, and either can cross the other.
import type { Html } from "effect/ui/html";
import { SortableList } from "#SortableList.ts";

const DIVIDER = "Saving for later";

interface EatingOptions<M> {
	readonly eaten: readonly string[];
	readonly onSort: (sorted: { readonly eaten: readonly string[]; readonly saved: readonly string[] }) => M;
	readonly saved: readonly string[];
}

export function EatingOrder<M>(h: Html.H<M>, { eaten, onSort, saved }: EatingOptions<M>) {
	return SortableList(
		h,
		"Eating order",
		[...eaten, DIVIDER, ...saved],
		{
			id: String,
			name: String,
			onPick: (sorted) => onSort({ eaten: sorted.slice(0, sorted.indexOf(DIVIDER)), saved: sorted.slice(sorted.indexOf(DIVIDER) + 1) }),
		},
		(meal) => (meal === DIVIDER ? h.p.class("kit-hint").children(DIVIDER) : h.p(meal)),
	);
}
