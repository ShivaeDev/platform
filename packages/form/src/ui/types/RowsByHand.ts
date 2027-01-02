import type { CaseNames } from "#ui/types/CaseFields.ts";
import type { CaseContents, CasesLabel, CaseViews, LeftInCases } from "#ui/types/caseViews.ts";
import type { Fields, StructOf } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { Contents, Each, PartView, Says, Undrawn } from "#ui/types/partFields.ts";
import type { Left, Piece } from "#ui/types/Shows.ts";

type Guide = 'Say after the label what one row is called, and which fields it has: ("Lines", "Line", (line) => [line.text(…), …])';
// What one row is called stands above it, on its buttons, on the button for one more and in what is said of it.
export interface RowsOfStruct<P extends string, F extends Fields, TGuide extends string = Guide> {
	(label: TGuide, one?: unknown): Piece<P>;
	<const C extends Contents>(label: Says<Undrawn<F, C>>, one: string, row: PartView<F, C>, look?: Look): Piece<P, Left<Each<C>>>;
}
interface RowsOfCases<P extends string, S extends Fields[string]> {
	(
		label: 'Say after the label what one row is called, and which cases it has: ("Steps", "Step", { bake: ["Bake", (step) => […]], … })',
		one?: unknown,
	): Piece<P>;
	<const C extends CaseContents<S>>(
		label: CasesLabel<S, CaseNames<S>, C>,
		one: string,
		cases: CaseViews<S, C>,
		look?: Look,
	): Piece<P, LeftInCases<S, C>>;
}
export type RowsByHand<P extends string, Item extends Fields[string]> = [StructOf<Item>] extends [never]
	? RowsOfCases<P, Item>
	: RowsOfStruct<P, StructOf<Item>>;
