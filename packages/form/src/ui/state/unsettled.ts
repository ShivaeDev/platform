import { Equal } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";
import type { Reading } from "#ui/schema/readPlan.ts";
import { isRows } from "#ui/schema/rows.ts";
import { valueAt } from "#ui/schema/valuesIn.ts";
import { withWhole } from "#ui/schema/withWhole.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { Read } from "#ui/state/formRules.ts";

interface Reads {
	readonly plan: Group;
	readonly read: (state: Read, props: FormProps) => Reading;
}

// Typed text goes once the page's record says the same. The choice around it stays, or a later record with another one would hide it. What
// follows another field is no record, so her text stays there also while both are the same.
export function unsettled({ plan, read }: Reads, state: Read, props: FormProps): Values {
	const now = read(state, props);
	const { drafts } = now;
	const untouched = read({ ...state, typed: {} }, props);
	const without = untouched.drafts;
	// Rows are called by their place in the record they came from, so in a newer one the same name may stand for another row. What somebody wrote in
	// them is settled once the whole field says the same.
	const lists = Object.keys(state.typed).filter((path) => isRows(state.typed[path]));
	const settled = lists
		.map((path) => fieldAt(plan, path)[0])
		.filter(
			(field) =>
				Equal.equals(valueAt(now.input, field), valueAt(untouched.input, field)) && !Object.keys(now.wrong).some((path) => isInside(path, field)),
		);
	const unsaid = Object.fromEntries(Object.entries(state.typed).filter(([path]) => !settled.some((field) => isInside(path, field))));
	const open = Object.entries(unsaid).filter(
		([path]) =>
			lists.some((list) => isInside(path, list)) || untouched.following.has(path) || !(path in drafts && Equal.equals(drafts[path], without[path])),
	);
	const left = withWhole(plan, Object.fromEntries(open), unsaid);
	return Object.assign({}, ...Object.keys(left).map((path) => casesAround(plan, path, drafts)), left);
}
