import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Wrong } from "#ui/schema/readPlan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import { type FormRules, sameReading } from "#ui/state/formRules.ts";

function wrongNow({ asked, refused, submitted }: FormState, wrong: Wrong) {
	const own = Object.entries(wrong).filter(([path]) => submitted || asked.includes(path));
	if (refused === null || refused.field === null) {
		return own;
	}
	const { field, message } = refused;
	return [...own.filter(([path]) => path !== field), [field, message] as const];
}

export type ShownForm = ReturnType<typeof shownForm>;

// What the view reads of a form.
export function shownForm(rules: FormRules, state: FormState, props: FormProps) {
	const now = rules.reading(state, props);
	const untouched = rules.reading({ ...state, typed: {} }, props);
	const { drafts, input, wrong } = now;
	const dirty = !sameReading(now, untouched);
	return {
		before: state.before && dirty,
		dirty,
		drafts,
		failed: state.refused !== null,
		hasLines: (path: string) => String(untouched.drafts[path] ?? "").includes("\n"),
		place: rules.draftKey(props),
		plan: rules.plan,
		saved: state.saved,
		saving: state.sent !== null,
		shows: (values: Values) => Object.entries(typedAs(rules.plan, values)).every(([path, value]) => Equal.equals(drafts[path] ?? "", value ?? "")),
		told: state.told,
		valueAt: (path: string) =>
			Object.keys(wrong).some((at) => isInside(at, path))
				? undefined
				: path.split(".").reduce<unknown>((from, name) => valuesIn(from)?.[name], input),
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
