import { Equal } from "effect";
import type { Plan, Values } from "#ui/schema/Plan.ts";
import type { Wrong } from "#ui/schema/readPlan.ts";
import { byPlace } from "#ui/schema/rowPaths.ts";
import { itemsIn, valueAt } from "#ui/schema/valuesIn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { type FormState, judges } from "#ui/state/form.ts";
import { type FormRules, sameReading } from "#ui/state/formRules.ts";
import { overtaken, theirsAt } from "#ui/state/overtaken.ts";
import { ownAt } from "#ui/state/ownAt.ts";
import { soFar } from "#ui/state/soFar.ts";
import { PICK_AGAIN } from "#ui/state/unpicked.ts";

function wrongNow(state: FormState, wrong: Wrong) {
	const { refused } = state;
	const own = Object.entries(wrong).filter(([path]) => judges(state, path));
	if (refused === null || refused.field === null) {
		return own;
	}
	const { field, message } = refused;
	return [...own.filter(([path]) => path !== field), [field, message] as const];
}

// What the view reads of a form.
export function shownForm(rules: FormRules, state: FormState, props: FormProps) {
	const now = rules.reading(state, props);
	const untouched = rules.reading({ ...state, typed: {} }, props);
	const { drafts, wrong } = now;
	const fields = overtaken(rules, state, props);
	const dirty = !sameReading(now, untouched);
	return {
		before: state.before && dirty,
		dirty,
		drafts,
		failed: state.refused !== null,
		hasLines: (path: string) => String(untouched.drafts[path] ?? "").includes("\n"),
		heldAt: (path: string) => state.typed[path],
		isGone: (path: string) => wrong[path] === PICK_AGAIN,
		isSeen: (path: string) => state.seen.includes(path),
		overtaken: fields,
		ownAt: ownAt(rules, state, props, drafts, untouched.drafts),
		place: rules.draftKey(props),
		savedAt: (path: string) => untouched.drafts[path],
		saving: state.sent !== null,
		theirsAt: (path: string) => theirsAt(state, props, fields, path),
		told: state.told,
		typing: state.typing,
		valueAt: (path: string, plan: Plan) => soFar(now, plan, path, valueAt(now.input, byPlace(drafts, path))),
		wrong: wrongNow(state, wrong),
	};
}

export function holds(drafts: Values, path: string, value: unknown): boolean {
	return itemsIn(drafts[path]).some((each) => Equal.equals(each, value));
}

// Several picks keep the order in which they are offered.
export function toggled(drafts: Values, path: string, value: unknown, among: readonly unknown[]): readonly unknown[] {
	const elsewhere = itemsIn(drafts[path]).filter((each) => !among.some((one) => Equal.equals(one, each)));
	return [...elsewhere, ...among.filter((one) => holds(drafts, path, one) !== Equal.equals(one, value))];
}
