import { Order } from "effect";
import type { Draft } from "#ui/drafts/stored.ts";
import { withAllBack } from "#ui/schema/goneRows.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { isNew, withGone } from "#ui/schema/rows.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { typedOver } from "#ui/state/overtaken.ts";
import { stood } from "#ui/state/stood.ts";

// The page that comes back counts the rows of its record anew, and the text calls them as they were called when it was written. Each is called that
// way again, or nobody knows what the record holds in the row that somebody typed into.
function rowsAsCalled(typed: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).flatMap(([path, draft]) => {
			const known = withAllBack(withGone(draft)).filter((row) => !isNew(row));
			return known.length > 0 ? [[path, known]] : [];
		}),
	);
}

export function restored(rules: FormRules, state: FormState, props: FormProps, { byHand, start, typed, typedOver: over }: Draft): FormState {
	// A page that a server drew brings the id and the day that the server made, and every visitor of a stored page would save under that id.
	const fresh = state.opened ? state.start : rules.starting();
	const all = { ...typed, ...state.typed };
	const both = {
		...state,
		start: { ...fresh, ...start },
		stood: { ...rowsAsCalled(all), ...state.stood },
		typed: all,
		typedOver: { ...over, ...state.typedOver },
	};
	const left = rules.unsettled(both, props);
	return {
		...both,
		before: state.before || Object.keys(typed).some((path) => path in left && !(path in state.typed)),
		byHand: [...new Set([...state.byHand, ...byHand.filter((path) => path in left)])].sort(Order.String),
		opened: true,
		typed: left,
		typedOver: typedOver(rules, { ...both, typed: left }, props),
	};
}

export function receivedRow(rules: FormRules, state: FormState, props: FormProps, before: FormProps["row"]): FormState {
	const typed = state.sent === null ? rules.unsettled(state, { ...props, row: before }) : state.typed;
	const next = { ...state, lastSaved: {}, stood: stood(rules, state, { ...props, row: before }), typed };
	const left = rules.unsettled(next, props);
	return { ...next, sent: state.sent && { ...state.sent, newer: true }, typed: left, typedOver: typedOver(rules, { ...next, typed: left }, props) };
}

export function startedOver(rules: FormRules, { lastSaved, opened, sent }: FormState): FormState {
	return { ...emptyState(rules.starting()), lastSaved, opened, sent };
}
