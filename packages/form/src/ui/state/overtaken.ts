import { Hash } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { onScreen } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";

type Typed = Pick<FormState, "lastSaved" | "typed" | "typedOver">;

function fieldOf(path: string): string {
	return path.split(".")[0] ?? "";
}

function standing({ lastSaved }: Pick<FormState, "lastSaved">, { row }: FormProps): Values {
	return { ...row, ...lastSaved };
}

// What stood in each field when somebody began to type over it. A hash tells whether it has changed, and the device need not keep the text itself.
export function typedOver(rules: FormRules, state: Typed, props: FormProps): FormState["typedOver"] {
	const stands = standing(state, props);
	const fields = new Set(Object.keys(state.typed).map(fieldOf));
	return Object.fromEntries(
		[...fields].filter((field) => rules.isGiven(props, field)).map((field) => [field, state.typedOver[field] ?? Hash.hash(stands[field])]),
	);
}

// The fields that somebody else has saved since. A form that saves by itself asks nothing: there the last save wins.
export function overtaken(rules: FormRules, state: FormState, props: FormProps): readonly string[] {
	const stands = standing(state, props);
	const changed = Object.keys(state.typedOver).filter((field) => Hash.hash(stands[field]) !== state.typedOver[field]);
	if (changed.length === 0 || state.sent !== null || props.drawn.savesItself) {
		return [];
	}
	const mine = new Set(Object.keys(onScreen(props.drawn, state.byHand, rules.unsettled(state, props))).map(fieldOf));
	return changed.filter((field) => mine.has(field));
}

export function theirsAt(state: FormState, props: FormProps, fields: readonly string[], path: string): unknown {
	return fields.includes(fieldOf(path)) ? path.split(".").reduce<unknown>(within, standing(state, props)) : undefined;
}

function within(from: unknown, name: string): unknown {
	return valuesIn(from)?.[name];
}

export function keptMine(rules: FormRules, state: FormState, props: FormProps): FormState {
	const asked = overtaken(rules, state, props);
	const left = Object.fromEntries(Object.entries(state.typedOver).filter(([field]) => !asked.includes(field)));
	return { ...state, typedOver: typedOver(rules, { ...state, typedOver: left }, props) };
}

export function tookTheirs(rules: FormRules, state: FormState, props: FormProps): FormState {
	const asked = overtaken(rules, state, props);
	const typed = Object.fromEntries(Object.entries(state.typed).filter(([path]) => !asked.includes(fieldOf(path))));
	return {
		...state,
		byHand: state.byHand.filter((path) => path in typed),
		refused: null,
		typed,
		typedOver: typedOver(rules, { ...state, typed }, props),
	};
}
