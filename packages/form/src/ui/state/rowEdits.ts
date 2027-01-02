import { defaultsAt } from "#adapters/defaultsOf.ts";
import { withoutRow, withRowBack } from "#ui/schema/goneRows.ts";
import { listAt } from "#ui/schema/plansTo.ts";
import { isNew, keyOf, rowsIn, withGone, withNewRow } from "#ui/schema/rows.ts";
import { addedRows } from "#ui/state/addedRows.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { typed } from "#ui/state/typed.ts";

export function addedRow(rules: FormRules, state: FormState, props: FormProps, path: string): FormState {
	const { drafts } = rules.reading(state, props);
	const plan = listAt(rules.plan, path, drafts);
	if (plan === undefined || rowsIn(drafts[path]).length >= plan.most) {
		return state;
	}
	const value = withNewRow(withGone(drafts[path]), defaultsAt(plan.row, ""));
	const next = typed(rules, state, props, { also: {}, at: null, path, value });
	return { ...next, fresh: [...next.fresh, ...value.slice(-1).map((row) => `${path}.${keyOf(row)}`)] };
}

export function withRowsOf(
	rules: FormRules,
	state: FormState,
	props: FormProps,
	{ adds, path }: { readonly adds: readonly unknown[]; readonly path: string },
) {
	const { drafts } = rules.reading(state, props);
	const plan = listAt(rules.plan, path, drafts);
	if (plan === undefined) {
		return state;
	}
	const before = new Set(rowsIn(drafts[path]).map(keyOf));
	const { rows, typed: also } = addedRows(plan, path, { drafts, typed: state.typed }, adds);
	const next = typed(rules, state, props, { also, at: null, path, value: rows });
	const fresh = rows.map(keyOf).flatMap((key) => (before.has(key) ? [] : [`${path}.${key}`]));
	return {
		...next,
		fresh: [...next.fresh, ...fresh],
		told: { again: state.told?.what === "added" && !state.told.again, id: fresh.at(-1) ?? path, what: "added" as const },
	};
}

export function removedRow(
	rules: FormRules,
	state: FormState,
	props: FormProps,
	{ key, path }: { readonly key: string; readonly path: string },
): FormState {
	const { drafts } = rules.reading(state, props);
	const row = rowsIn(drafts[path]).find((each) => keyOf(each) === key);
	// A second quick tap names a row that is gone already.
	if (row === undefined) {
		return state;
	}
	const rows = withGone(drafts[path]);
	const isBlank = isNew(row) && !Object.keys(state.typed).some((at) => at.startsWith(`${path}.${key}.`));
	const value = isBlank ? rows.filter((each) => each !== row) : withoutRow(rows, key);
	return typed(rules, state, props, { also: {}, at: null, path, value });
}

export function rowBack(rules: FormRules, state: FormState, props: FormProps, path: string): FormState {
	const rows = withGone(rules.reading(state, props).drafts[path]);
	return typed(rules, state, props, { also: {}, at: null, path, value: withRowBack(rows) });
}
