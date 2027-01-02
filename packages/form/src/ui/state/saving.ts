import { Equal } from "effect";
import { toKept } from "#ui/drafts/kept.ts";
import { casesAround } from "#ui/schema/casesAround.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { withWhole } from "#ui/schema/withWhole.ts";
import { onScreen } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import { emptyState, type FormState, refusedAgain } from "#ui/state/form.ts";
import { type FormRules, sameReading } from "#ui/state/formRules.ts";
import { overtaken, typedOver, withSent } from "#ui/state/overtaken.ts";
import { stood } from "#ui/state/stood.ts";

export interface Save {
	readonly asked: Values;
	readonly draft: string;
	readonly input: Values;
	readonly typed: Values;
}

export interface Step {
	readonly focus?: "first" | "save" | "whose" | "wrong" | undefined;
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
		// A new entry has been sent whole, so what she changes in it during its save is no entry of its own. A second message is.
		const more = props.drawn.sendsMore || rules.isWhole(props);
		return { state: Equal.equals(sent.typed, typed) || !more ? state : { ...state, savesNext: true } };
	}
	if (overtaken(rules, state, props).length > 0) {
		return { focus: "whose", state };
	}
	const now = rules.reading({ ...state, typed: onScreen(props.drawn, state.byHand, typed) }, props);
	const untouched = rules.reading({ ...state, typed: {} }, props);
	if (alone && sameReading(now, untouched)) {
		return { state };
	}
	if (alone && now.waits) {
		return { state: { ...state, savesNext: true } };
	}
	const tried = { ...state, fresh: alone ? state.fresh : [], refused: null, savesNext: false, submitted: true, told: null };
	if (Object.keys(now.wrong).length > 0) {
		if (state.told?.what === "saved" && Object.keys(typed).length === 0) {
			return { state: { ...state, told: null } };
		}
		return { focus: "wrong", state: { ...tried, told: refusedAgain(state) } };
	}
	return {
		save: {
			asked: asks(rules, props, typed),
			draft: rules.draftKey(props),
			input: rules.changedOnly(now.input, rules.reading({ ...state, typed: {} }, { ...props, drawn: { ...props.drawn, follows: new Map() } }).input),
			typed: toKept(rules.plan, typed),
		},
		state: {
			...tried,
			seen: [],
			sent: { before: { ...rules.rowOf(props), ...state.lastSaved }, input: now.input, newer: false, typed },
			typedOver: withSent(rules, state.typedOver, now.input),
		},
	};
}

export function refused(state: FormState, field: string | null, message: string): Step {
	const next = { ...state, refused: { field, message }, savesNext: false, sent: null };
	return field === null ? { state: next } : { focus: "wrong", state: { ...next, submitted: true, told: refusedAgain(state) } };
}

export function saved(rules: FormRules, state: FormState, props: FormProps, answer: unknown): Step {
	const { savesNext, sent, typed } = state;
	const sentText = sent?.typed ?? {};
	const later = Object.fromEntries(Object.entries(typed).filter(([path, draft]) => !Equal.equals(draft, sentText[path])));
	const left = withWhole(rules.plan, later, typed);
	const kept: FormState = {
		...emptyState(rules.starting()),
		byHand: state.byHand,
		fresh: state.fresh,
		lastSaved:
			sent?.newer === false
				? rules.savedInto(props, sent.input, answer)
				: rules.sentInto(props, onScreen(props.drawn, state.byHand, sentText), sent?.before ?? {}),
		opened: state.opened,
		stood: stood(rules, state, props),
		told: { again: false, id: "", what: "saved" },
		typed: Object.assign({}, ...Object.keys(left).map((path) => casesAround(rules.plan, path, typed)), left),
	};
	const input = sent?.input ?? {};
	const known = withSent(rules, state.typedOver, input, { ...input, ...rules.recordIn(valuesIn(answer) ?? {}) });
	const next = { ...kept, typedOver: typedOver(rules, { ...kept, typedOver: known }, props) };
	if (savesNext) {
		return save(rules, next, props, true);
	}
	const startsOver = Object.keys(sentText).some((path) => !rules.isGiven(props, path.split(".")[0] ?? ""));
	return { focus: startsOver && !props.drawn.savesItself ? "first" : undefined, state: next };
}
