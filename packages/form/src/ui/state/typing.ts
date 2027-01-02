import { Order } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";
import { type Fill, type Filled, isChoice } from "#ui/state/Fill.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { keptMine, overtaken, tookTheirs, typedOver } from "#ui/state/overtaken.ts";
import type { Step } from "#ui/state/saving.ts";

interface Change {
	readonly also: Values;
	readonly at: number | null;
	readonly path: string;
	readonly value: unknown;
}

// What the server said against a field stands there until that field changes.
function answered(refused: FormState["refused"], drafts: Values): FormState["refused"] {
	const field = refused?.field;
	return refused !== null && typeof field === "string" && Object.keys(drafts).some((path) => isInside(field, path))
		? { ...refused, field: null }
		: refused;
}

function withBox(boxes: readonly unknown[], at: number, value: unknown) {
	return Array.from({ length: Math.max(boxes.length, at + 1) }, (_, index) => (index === at ? value : (boxes[index] ?? "")));
}

export function typed(rules: FormRules, state: FormState, props: FormProps, { also, at, path, value }: Change): FormState {
	const { drafts } = rules.reading(state, props);
	const now = { ...also, [path]: at === null ? value : withBox(itemsIn(drafts[path]), at, value) };
	const next = { ...state.typed, ...casesAround(rules.plan, path, drafts), ...now };
	return {
		...state,
		byHand: [...new Set([...state.byHand.filter((hand) => !(hand in also)), path])].sort(Order.String),
		refused: answered(state.refused, now),
		told: null,
		typed: next,
		typedOver: typedOver(rules, { ...state, typed: next }, props),
	};
}

function filledBy(rules: FormRules, state: FormState, props: FormProps, fill: Fill): FormState {
	const { drafts } = rules.reading(state, props);
	const filling = fill(drafts, rules.reading({ ...state, typed: {} }, props).drafts);
	const given: Values = Object.assign({}, ...Object.keys(filling).map((path) => casesAround(rules.plan, path, drafts)), filling);
	const next = { ...state.typed, ...given };
	return {
		...state,
		byHand: state.byHand.filter((hand) => !(hand in given)),
		refused: answered(state.refused, given),
		typed: next,
		typedOver: typedOver(rules, { ...state, typed: next }, props),
	};
}

function filledWith(rules: FormRules, state: FormState, props: FormProps, fill: Filled): FormState {
	if (isChoice(fill)) {
		return (fill.whose === "mine" ? keptMine : tookTheirs)(rules, state, props, fill.field);
	}
	return typeof fill === "function" ? filledBy(rules, state, props, fill) : typed(rules, state, props, { ...fill, at: null });
}

export function filled(rules: FormRules, before: FormState, props: FormProps, fills: readonly Filled[]): Step {
	const state = fills.reduce((now, fill) => filledWith(rules, now, props, fill), before);
	const next = overtaken(rules, state, props).length > 0 ? "whose" : "save";
	return { focus: fills.some(isChoice) ? next : undefined, state };
}

// A field says what is wrong once the person has left it, not while they still type.
export function left(rules: FormRules, state: FormState, props: FormProps, { id, path }: { readonly id: string; readonly path: string }): FormState {
	const { asked, submitted, told } = state;
	const known = submitted || asked.includes(id);
	const toldSinceTyping = told !== null;
	if (!(path in state.typed) || (known && toldSinceTyping)) {
		return state;
	}
	const next = known ? state : { ...state, asked: [...asked, id].sort(Order.String) };
	return id in rules.reading(state, props).wrong ? { ...next, told: { again: false, id, what: "left" } } : next;
}
