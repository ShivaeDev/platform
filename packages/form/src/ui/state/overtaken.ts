import { Equal } from "effect";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import { type Disputed, disputedRows } from "#ui/schema/mergedRows.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { isRows, keyOf } from "#ui/schema/rows.ts";
import { itemsIn, valueAt } from "#ui/schema/valuesIn.ts";
import { isInside, onScreen } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { hashAt } from "#ui/state/hashAt.ts";

type Known = FormState["typedOver"];
type Typed = Pick<FormState, "lastSaved" | "typed" | "typedOver">;

function standing({ lastSaved }: Pick<FormState, "lastSaved">, { row }: FormProps): Values {
	return { ...row, ...lastSaved };
}

function fieldsOf({ plan }: FormRules, typed: Values): readonly string[] {
	return [...new Set(Object.keys(typed).map((path) => fieldAt(plan, path)[0]))];
}

// What stood in each field when somebody began to type over it, and what they have sent for it since. Anything else there is somebody else's. The
// device keeps only hashes, and so not the text that was there. Values without an identity are suggestions for a new entry, which nobody owns.
export function typedOver(rules: FormRules, state: Typed, props: FormProps): Known {
	const stands = standing(state, props);
	return rules.isRecord(props)
		? Object.fromEntries(fieldsOf(rules, state.typed).map((field) => [field, state.typedOver[field] ?? [hashAt(rules, props, stands, field)]]))
		: {};
}

export function withSent(rules: FormRules, props: FormProps, known: Known, ...sent: readonly Values[]): Known {
	return Object.fromEntries(
		Object.entries(known).map(([field, hashes]) => [field, [...new Set([...hashes, ...sent.map((values) => hashAt(rules, props, values, field))])]]),
	);
}

export function disputedIn(rules: FormRules, state: FormState, props: FormProps, field: string): Disputed | undefined {
	const [, plan] = fieldAt(rules.plan, field);
	if (plan?.kind !== "rows") {
		return undefined;
	}
	const typed = onScreen(props.drawn, state.byHand, state.typed);
	const { drafts, input } = rules.reading({ ...state, typed }, props);
	return disputedRows(plan, field, {
		drafts: drafts[field],
		input: itemsIn(valueAt(input, field)),
		theirs: itemsIn(valueAt(standing(state, props), field)),
		typed,
	});
}

export function overtaken(rules: FormRules, state: FormState, props: FormProps): readonly string[] {
	const stands = standing(state, props);
	const changed = Object.entries(state.typedOver).filter(([field, known]) => !known.includes(hashAt(rules, props, stands, field)));
	if (changed.length === 0 || state.sent !== null) {
		return [];
	}
	const typed = onScreen(props.drawn, state.byHand, rules.unsettled(state, props));
	const mine = fieldsOf(rules, typed);
	const now = rules.reading({ ...state, typed }, props);
	const untouched = rules.reading({ ...state, typed: {} }, props).input;
	function isSame(field: string) {
		return !Object.keys(now.wrong).some((path) => isInside(path, field)) && Equal.equals(valueAt(now.input, field), valueAt(untouched, field));
	}
	return changed
		.map(([field]) => field)
		.filter((field) => mine.includes(field) && !isSame(field) && disputedIn(rules, state, props, field)?.keys.size !== 0);
}

export function theirsAt(state: FormState, props: FormProps, fields: readonly string[], field: string): unknown {
	return fields.includes(field) ? (valueAt(standing(state, props), field) ?? null) : undefined;
}

export function keptMine(rules: FormRules, state: FormState, props: FormProps, field: string): FormState {
	const { [field]: _, ...others } = state.typedOver;
	return { ...state, told: null, typedOver: typedOver(rules, { ...state, typedOver: others }, props) };
}

function withoutMine(rules: FormRules, state: FormState, props: FormProps, field: string): Values {
	const held = state.typed[field];
	const rows = disputedIn(rules, state, props, field)?.rows ?? new Set();
	if (rows.size === 0 || !isRows(held)) {
		return Object.fromEntries(Object.entries(state.typed).filter(([path]) => fieldAt(rules.plan, path)[0] !== field));
	}
	const left = held.flatMap((row) => {
		if (!rows.has(keyOf(row))) {
			return [row];
		}
		const { back: _, gone: __, ...theirs } = row;
		return row.from === undefined ? [] : [theirs];
	});
	const typed = Object.entries(state.typed).filter(([path]) => path !== field && ![...rows].some((row) => isInside(path, `${field}.${row}`)));
	return { ...Object.fromEntries(typed), ...(left.length > 0 && { [field]: left }) };
}

export function tookTheirs(rules: FormRules, state: FormState, props: FormProps, field: string): FormState {
	const typed = withoutMine(rules, state, props, field);
	const { [field]: _, ...others } = state.typedOver;
	return {
		...state,
		byHand: state.byHand.filter((path) => path in typed),
		refused: null,
		told: null,
		typed,
		typedOver: typedOver(rules, { ...state, typed, typedOver: others }, props),
	};
}
