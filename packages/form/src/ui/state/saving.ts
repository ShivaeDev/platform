import { Equal } from "effect";
import { toKept } from "#ui/drafts/kept.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { onScreen } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, type FormState, refusedAgain } from "#ui/state/form.ts";
import { type FormRules, sameReading } from "#ui/state/formRules.ts";

export interface Save {
	readonly asked: Values;
	readonly draft: string;
	readonly input: Values;
	readonly typed: Values;
}

export interface Step {
	readonly focus?: "first" | "wrong" | undefined;
	readonly save?: Save;
	readonly state: FormState;
}

export function asks(rules: FormRules, props: FormProps, typed: Values): Values {
	return { ...rules.rowOf(props), typed };
}

// Who saves during a save sends once more what is new since. `alone` is a form that saves by itself: it sends only what changed.
export function save(rules: FormRules, state: FormState, props: FormProps, alone: boolean): Step {
	const { sent, typed } = state;
	if (sent !== null) {
		return { state: Equal.equals(sent.typed, typed) ? state : { ...state, again: true } };
	}
	const now = rules.reading({ ...state, typed: onScreen(props.drawn, state.byHand, typed) }, props);
	const untouched = rules.reading({ ...state, typed: {} }, props);
	if (alone && sameReading(now, untouched)) {
		return { state };
	}
	const tried = { ...state, refused: null, submitted: true, told: null };
	if (Object.keys(now.wrong).length > 0) {
		// The second press of a double click meets a form that has just started over.
		if (state.told?.what === "saved" && Object.keys(typed).length === 0) {
			return { state: { ...state, told: null } };
		}
		return { focus: "wrong", state: { ...tried, told: refusedAgain(state) } };
	}
	return {
		save: {
			asked: asks(rules, props, typed),
			draft: rules.draftKey(props),
			input: rules.changedOnly(now.input, untouched.input),
			typed: toKept(rules.plan, typed),
		},
		state: { ...tried, sent: { input: now.input, newer: false, typed } },
	};
}

export function refused(state: FormState, field: string | null, message: string): Step {
	const next = { ...state, again: false, refused: { field, message }, sent: null };
	return field === null ? { state: next } : { focus: "wrong", state: { ...next, submitted: true, told: refusedAgain(state) } };
}

export function saved(rules: FormRules, state: FormState, props: FormProps, answer: unknown): Step {
	const { again, sent, typed } = state;
	const sentText = sent?.typed ?? {};
	const next: FormState = {
		...emptyState(rules.starting()),
		byHand: state.byHand,
		kept: sent?.newer === false ? rules.savedInto(props, sent.input, answer) : {},
		opened: state.opened,
		told: { again: false, id: "", what: "saved" },
		typed: Object.fromEntries(Object.entries(typed).filter(([path, draft]) => !Equal.equals(draft, sentText[path]))),
	};
	if (again) {
		return save(rules, next, props, true);
	}
	const startsOver = Object.keys(sentText).some((path) => !rules.isGiven(props, path.split(".")[0] ?? ""));
	return { focus: startsOver && !props.drawn.savesItself ? "first" : undefined, state: next };
}
