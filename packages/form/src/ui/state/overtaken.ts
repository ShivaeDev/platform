import { Equal, Hash } from "effect";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { isInside, onScreen } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";

type Known = FormState["typedOver"];
type Typed = Pick<FormState, "lastSaved" | "typed" | "typedOver">;

function valueAt(values: Values, field: string): unknown {
	return field.split(".").reduce<unknown>((from, name) => valuesIn(from)?.[name], values);
}

function standing({ lastSaved }: Pick<FormState, "lastSaved">, { row }: FormProps): Values {
	return { ...row, ...lastSaved };
}

function hashAt({ plan }: FormRules, values: Values, field: string): number {
	const value = valueAt(values, field);
	return Hash.hash(Array.isArray(value) && fieldAt(plan, field)[1]?.kind === "many" ? new Set(value) : value);
}

function fieldsOf({ plan }: FormRules, typed: Values): readonly string[] {
	return [...new Set(Object.keys(typed).map((path) => fieldAt(plan, path)[0]))];
}

// What stood in each field when somebody began to type over it, and what they have sent for it since. Anything else there is somebody else's. The
// device keeps only hashes, and so not the text that was there. Values without an identity are suggestions for a new entry, which nobody owns.
export function typedOver(rules: FormRules, state: Typed, props: FormProps): Known {
	const stands = standing(state, props);
	return rules.isRecord(props)
		? Object.fromEntries(fieldsOf(rules, state.typed).map((field) => [field, state.typedOver[field] ?? [hashAt(rules, stands, field)]]))
		: {};
}

export function withSent(rules: FormRules, known: Known, ...sent: readonly Values[]): Known {
	return Object.fromEntries(
		Object.entries(known).map(([field, hashes]) => [field, [...new Set([...hashes, ...sent.map((values) => hashAt(rules, values, field))])]]),
	);
}

export function overtaken(rules: FormRules, state: FormState, props: FormProps): readonly string[] {
	const stands = standing(state, props);
	const changed = Object.entries(state.typedOver).filter(([field, known]) => !known.includes(hashAt(rules, stands, field)));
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
	return changed.map(([field]) => field).filter((field) => mine.includes(field) && !isSame(field));
}

export function theirsAt(state: FormState, props: FormProps, fields: readonly string[], field: string): unknown {
	return fields.includes(field) ? (valueAt(standing(state, props), field) ?? null) : undefined;
}

export function keptMine(rules: FormRules, state: FormState, props: FormProps, field: string): FormState {
	const { [field]: _, ...others } = state.typedOver;
	return { ...state, told: null, typedOver: typedOver(rules, { ...state, typedOver: others }, props) };
}

export function tookTheirs(rules: FormRules, state: FormState, props: FormProps, field: string): FormState {
	const typed = Object.fromEntries(Object.entries(state.typed).filter(([path]) => fieldAt(rules.plan, path)[0] !== field));
	return {
		...state,
		byHand: state.byHand.filter((path) => path in typed),
		refused: null,
		told: null,
		typed,
		typedOver: typedOver(rules, { ...state, typed }, props),
	};
}
