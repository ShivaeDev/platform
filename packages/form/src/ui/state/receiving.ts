import { Order } from "effect";
import type { Draft } from "#ui/drafts/stored.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";

export function restored(rules: FormRules, state: FormState, props: FormProps, { byHand, start, typed }: Draft): FormState {
	const both = { ...state, start: { ...state.start, ...start }, typed: { ...typed, ...state.typed } };
	const left = rules.unsettled(both, props);
	return {
		...both,
		before: state.before || Object.keys(typed).some((path) => path in left && !(path in state.typed)),
		byHand: [...new Set([...state.byHand, ...byHand.filter((path) => path in left)])].sort(Order.String),
		opened: true,
		typed: left,
	};
}

export function receivedRow(rules: FormRules, state: FormState, props: FormProps): FormState {
	const next = { ...state, kept: {} };
	return { ...next, sent: state.sent && { ...state.sent, newer: true }, typed: rules.unsettled(next, props) };
}

export function startedOver(rules: FormRules, { kept, opened, saved, sent }: FormState): FormState {
	return { ...emptyState(rules.starting()), kept, opened, saved, sent };
}
