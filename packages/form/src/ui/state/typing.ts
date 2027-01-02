import { Order } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { type Fill, type Filled, isChoice } from "#ui/state/Fill.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { type FormState, judges } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { keptMine, overtaken, tookTheirs, typedOver } from "#ui/state/overtaken.ts";
import { withRowsOf } from "#ui/state/rowEdits.ts";
import type { Step } from "#ui/state/saving.ts";
import { answered, typed, without } from "#ui/state/typed.ts";

function filledBy(rules: FormRules, state: FormState, props: FormProps, fill: Fill, own = false): FormState {
	const { drafts } = rules.reading(state, props);
	const filling = fill(drafts, rules.reading({ ...state, typed: {} }, props).drafts);
	const given: Values = Object.assign({}, ...Object.keys(filling).map((path) => casesAround(rules.plan, path, drafts)), filling);
	const next = { ...without(state.typed, filling), ...given };
	return {
		...state,
		byHand: [...state.byHand.filter((hand) => !(hand in given)), ...(own ? Object.keys(filling) : [])].sort(Order.String),
		refused: answered(state.refused, given),
		typed: next,
		typedOver: typedOver(rules, { ...state, typed: next }, props),
	};
}

function filledWith(rules: FormRules, state: FormState, props: FormProps, fill: Filled): FormState {
	if (isChoice(fill)) {
		return (fill.whose === "mine" ? keptMine : tookTheirs)(rules, state, props, fill.field);
	}
	if (typeof fill === "function") {
		return filledBy(rules, state, props, fill);
	}
	if ("to" in fill) {
		return filledBy(rules, state, props, fill.to, true);
	}
	return "adds" in fill ? withRowsOf(rules, state, props, fill) : typed(rules, state, props, { ...fill, at: null });
}

export function filled(rules: FormRules, before: FormState, props: FormProps, fills: readonly Filled[]): Step {
	const state = fills.reduce((now, fill) => filledWith(rules, now, props, fill), before);
	const next = overtaken(rules, state, props).length > 0 ? "whose" : "save";
	return { focus: fills.some(isChoice) ? next : undefined, state };
}

// A field says what is wrong once the person has left it, not while they still type.
export function left(rules: FormRules, state: FormState, props: FormProps, { id, path }: { readonly id: string; readonly path: string }): FormState {
	const { asked, told } = state;
	const known = judges(state, id);
	const toldSinceTyping = told !== null;
	if (!(path in state.typed) || (known && toldSinceTyping)) {
		return state;
	}
	const next = known ? state : { ...state, asked: [...asked, id].sort(Order.String) };
	return id in rules.reading(state, props).wrong ? { ...next, told: { again: false, id, what: "left" } } : next;
}
