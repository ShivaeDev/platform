import { Order } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";

interface Change {
	readonly also: Values;
	readonly at: number | null;
	readonly path: string;
	readonly value: unknown;
}

// What the server said against a field stands there until that field changes.
function answered(refused: FormState["refused"], drafts: Values): FormState["refused"] {
	return refused !== null && refused.field !== null && refused.field in drafts ? { ...refused, field: null } : refused;
}

function withBox(boxes: readonly unknown[], at: number, value: unknown) {
	return Array.from({ length: Math.max(boxes.length, at + 1) }, (_, index) => (index === at ? value : (boxes[index] ?? "")));
}

export function typed(rules: FormRules, state: FormState, props: FormProps, { also, at, path, value }: Change): FormState {
	const { drafts } = rules.reading(state, props);
	const now = { ...also, [path]: at === null ? value : withBox(itemsIn(drafts[path]), at, value) };
	return {
		...state,
		byHand: [...new Set([...state.byHand.filter((hand) => !(hand in also)), path])].sort(Order.String),
		refused: answered(state.refused, now),
		told: null,
		typed: { ...state.typed, ...casesAround(rules.plan, path, drafts), ...now },
	};
}

export function filled({ plan }: FormRules, state: FormState, values: Values): FormState {
	const given = typedAs(plan, values);
	return {
		...state,
		byHand: state.byHand.filter((hand) => !(hand in given)),
		refused: answered(state.refused, given),
		typed: { ...state.typed, ...given },
	};
}

// A field says what is wrong once the person has left it, not while they still type.
export function left(rules: FormRules, state: FormState, props: FormProps, { id, path }: { readonly id: string; readonly path: string }): FormState {
	const { asked, submitted } = state;
	if (submitted || asked.includes(id) || !(path in state.typed)) {
		return state;
	}
	const next = { ...state, asked: [...asked, id].sort(Order.String) };
	return id in rules.reading(state, props).wrong ? { ...next, told: { again: false, id, what: "left" } } : next;
}
