import { withAllBack } from "#ui/schema/goneRows.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { byPlace } from "#ui/schema/rowPaths.ts";
import { isRows, type RowDraft, rowsIn, withHeld } from "#ui/schema/rows.ts";
import { itemsIn, valueAt } from "#ui/schema/valuesIn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormRules, Read } from "#ui/state/formRules.ts";

// A save or a newer record takes the place of the rows, while somebody may be typing on. So each row is called as it was: called by its new place,
// the field under their hands would be that of another row. A form that saves by itself saves each removal at once, so there a row that is gone can
// be put back after that too, with what was right in it.
export function stood(rules: FormRules, state: Read, props: FormProps): Values {
	const now = rules.reading(state, props);
	function held(path: string, draft: readonly RowDraft[]): readonly RowDraft[] {
		const rows = props.drawn.savesItself ? draft : rowsIn(draft);
		const { drafts, input } =
			rows.length === rowsIn(rows).length ? now : rules.reading({ ...state, typed: { ...state.typed, [path]: withAllBack(rows) } }, props);
		return withHeld(rows, itemsIn(valueAt(input, byPlace(drafts, path))));
	}
	return Object.fromEntries(
		Object.entries(now.drafts).flatMap(([path, draft]) => (isRows(draft) && draft.length > 0 ? [[path, held(path, draft)]] : [])),
	);
}
