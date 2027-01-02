import { Equal } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";
import type { Reading } from "#ui/schema/readPlan.ts";
import { outwardIn } from "#ui/schema/records.ts";
import { isRows, keyOf } from "#ui/schema/rows.ts";
import { valueAt } from "#ui/schema/valuesIn.ts";
import { withWhole } from "#ui/schema/withWhole.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { Read } from "#ui/state/formRules.ts";
import { putBack, waitingIn, withFrom } from "#ui/state/putBack.ts";

interface Reads {
	readonly plan: Group;
	readonly read: (state: Read, props: FormProps) => Reading;
}

// Typed text goes once the page's record says the same. The choice around it stays, or a later record with another one would hide it.
export function unsettled({ plan, read }: Reads, state: Read, props: FormProps): Values {
	const now = read(state, props);
	const { drafts } = now;
	const untouched = read({ ...state, typed: {} }, props);
	const without = untouched.drafts;
	const sent = outwardIn(plan, now.input);
	const saved = outwardIn(plan, untouched.input);
	// Rows are called by their place in the record they came from, so in a newer one the same name may stand for another row. What somebody wrote in
	// them is settled once the whole field says the same.
	const lists = Object.keys(state.typed).filter((path) => isRows(state.typed[path]));
	const waiting = waitingIn(state.typed, drafts);
	const settled = lists
		.map((path) => fieldAt(plan, path)[0])
		.filter((field) => !waiting.some((path) => isInside(path, field)))
		.filter((field) => Equal.equals(valueAt(sent, field), valueAt(saved, field)) && !Object.keys(now.wrong).some((path) => isInside(path, field)));
	const back = new Map(putBack(plan, now, untouched.input, state.typed));
	const same = [...settled, ...back.keys()];
	const unsaid = Object.fromEntries(
		Object.entries(state.typed)
			.filter(([path]) => !same.some((field) => isInside(path, field)))
			.map(([path, draft]) => [
				path,
				isRows(draft) ? draft.map((row) => (row.from === undefined ? withFrom(row, back.get(`${path}.${keyOf(row)}`)) : row)) : draft,
			]),
	);
	const open = Object.entries(unsaid).filter(
		([path]) => lists.some((list) => isInside(path, list)) || !(path in drafts && Equal.equals(drafts[path], without[path])),
	);
	const left = withWhole(plan, Object.fromEntries(open), unsaid);
	return Object.assign({}, ...Object.keys(left).map((path) => casesAround(plan, path, drafts)), left);
}
