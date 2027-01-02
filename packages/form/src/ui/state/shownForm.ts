import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Wrong } from "#ui/schema/readPlan.ts";
import { itemsIn, valueAt } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import { type FormRules, sameReading } from "#ui/state/formRules.ts";
import { overtaken, theirsAt } from "#ui/state/overtaken.ts";
import { ownAt } from "#ui/state/ownAt.ts";

function wrongNow({ asked, refused, submitted }: FormState, wrong: Wrong) {
	const own = Object.entries(wrong).filter(([path]) => submitted || asked.includes(path));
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
	const { drafts, input, wrong } = now;
	const fields = overtaken(rules, state, props);
	const dirty = !sameReading(now, untouched);
	return {
		before: state.before && dirty,
		dirty,
		drafts,
		failed: state.refused !== null,
		hasLines: (path: string) => String(untouched.drafts[path] ?? "").includes("\n"),
		heldAt: (path: string) => state.typed[path],
		isSeen: (path: string) => state.seen.includes(path),
		overtaken: fields,
		ownAt: ownAt(rules, state, props, drafts),
		place: rules.draftKey(props),
		saving: state.sent !== null,
		theirsAt: (path: string) => theirsAt(state, props, fields, path),
		told: state.told,
		valueAt: (path: string) => (Object.keys(wrong).some((at) => isInside(at, path)) ? undefined : valueAt(input, path)),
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
