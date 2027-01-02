import { Equal, Order } from "effect";
import type { Draft } from "#ui/drafts/stored.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { typedOver } from "#ui/state/overtaken.ts";
import { stood } from "#ui/state/stood.ts";

export function restored(rules: FormRules, state: FormState, props: FormProps, { byHand, start, typed, typedOver: over }: Draft): FormState {
	// A page that a server drew brings the id and the day that the server made, and every visitor of a stored page would save under that id.
	const fresh = state.opened ? state.start : rules.starting();
	const both = { ...state, start: { ...fresh, ...start }, typed: { ...typed, ...state.typed }, typedOver: { ...over, ...state.typedOver } };
	const left = props.readOnly ? both.typed : rules.unsettled(both, props);
	return {
		...both,
		before: state.before || Object.keys(typed).some((path) => path in left && !(path in state.typed)),
		byHand: [...new Set([...state.byHand, ...byHand.filter((path) => path in left)])].sort(Order.String),
		opened: true,
		typed: left,
		typedOver: props.readOnly ? both.typedOver : typedOver(rules, { ...both, typed: left }, props),
	};
}

// A field that she put back as it was before is not hers to keep, unless a save under way still says otherwise.
export function receivedRow(rules: FormRules, { locked, ...now }: FormState, props: FormProps, standing: FormProps["row"]): FormState {
	const state = { ...now, locked: null };
	const before = locked ?? standing;
	if (props.readOnly) {
		return { ...state, locked: before };
	}
	if (locked !== null && Equal.equals(locked, rules.rowOf(props))) {
		return state;
	}
	const typed = state.sent === null ? rules.unsettled(state, { ...props, row: before }) : state.typed;
	const next = { ...state, lastSaved: {}, stood: stood(rules, state, { ...props, row: before }), typed };
	const left = rules.unsettled(next, props);
	return { ...next, sent: state.sent && { ...state.sent, newer: true }, typed: left, typedOver: typedOver(rules, { ...next, typed: left }, props) };
}

export function startedOver(rules: FormRules, { lastSaved, opened, sent }: FormState): FormState {
	return { ...emptyState(rules.starting()), lastSaved, opened, sent };
}
