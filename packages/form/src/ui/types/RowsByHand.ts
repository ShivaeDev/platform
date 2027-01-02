import type { CaseNames } from "#ui/types/CaseFields.ts";
import type { CaseContents, CasesLabel, CaseViews, LeftInCases } from "#ui/types/caseViews.ts";
import type { Fields, StructOf } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { Contents, PartView, Says, Undrawable, Undrawn } from "#ui/types/partFields.ts";
import type { Each, Left, Piece } from "#ui/types/Shows.ts";

// What one row is called stands above it, on its buttons, on the button for one more and in what is said of it.
type Nothing = Record<never, never>;
interface RowsOfStruct<P extends string, F extends Fields, K extends string> {
	(label?: Look | Says<Undrawable<F, K, '"One row", '>>, one?: string): Piece<P>;
	<const C extends Contents>(label: Says<Undrawn<F, C>>, one: string, row: PartView<F, C, K>, look?: Look): Piece<P, Left<Each<C>>>;
}
interface RowsOfCases<P extends string, S extends Fields[string], K extends string> {
	(label?: Look | CasesLabel<S, CaseNames<S>, Nothing, K>, one?: string): Piece<P>;
	<const C extends CaseContents<S>>(
		label: CasesLabel<S, CaseNames<S>, C, K>,
		one: string,
		cases: CaseViews<S, C, K>,
		look?: Look,
	): Piece<P, LeftInCases<S, C>>;
}
export type RowsByHand<P extends string, Item extends Fields[string], K extends string> = [StructOf<Item>] extends [never]
	? RowsOfCases<P, Item, K>
	: RowsOfStruct<P, StructOf<Item>, K>;
