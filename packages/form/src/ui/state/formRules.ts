import { Equal, type Schema } from "effect";
import { defaultsOf } from "#adapters/defaultsOf.ts";
import { type EarlierDay, earlierDays } from "#ui/drafts/fromEarlierDay.ts";
import { asksForDates } from "#ui/schema/asksForDates.ts";
import { withBrands } from "#ui/schema/brands.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { planOf } from "#ui/schema/planOf.ts";
import { type Reading, readPlan } from "#ui/schema/readPlan.ts";
import { byKey } from "#ui/schema/rowPaths.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { accepts } from "#ui/state/accepts.ts";
import { changedOnly } from "#ui/state/changedOnly.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import { isIn, stillOffered } from "#ui/state/offered.ts";
import { recordIn } from "#ui/state/recordIn.ts";
import { isDay, recordOf } from "#ui/state/recordOf.ts";
import { unasked } from "#ui/state/unasked.ts";
import { unpicked } from "#ui/state/unpicked.ts";
import { unread } from "#ui/state/unread.ts";
import { unsettled } from "#ui/state/unsettled.ts";

export type Read = Pick<FormState, "lastSaved" | "start" | "stood" | "typed">;

export interface FormCommand {
	readonly name: string;
	readonly payload: Schema.Struct<Schema.Struct.Fields>;
	readonly subject?: string | undefined;
}

export function sameReading(one: Reading, other: Reading): boolean {
	return Equal.equals(one.input, other.input) && Equal.equals(one.wrong, other.wrong);
}

export type FormRules = ReturnType<typeof formRules>;

export function formRules({ name, payload, subject = "" }: FormCommand) {
	const plan = withBrands(planOf(payload.ast), payload);
	const check = accepts(payload);

	function read({ lastSaved, start, stood, typed }: Read, { drawn, key, row }: Pick<FormProps, "drawn" | "key" | "row">): Reading {
		const follows = followed(drawn, { key, row });
		return readPlan(plan, { base: { ...start, ...row, ...lastSaved }, defaults: start, follows, stood, typed }, check);
	}
	function followed({ follows, offers }: FormProps["drawn"], props: Pick<FormProps, "key" | "row">): Values {
		function isOffered(path: string, value: unknown) {
			const among = offers.get(path)?.among;
			return among === undefined || [value].flat().every((each) => isIn(among, each) || isIn(among, String(each)));
		}
		return Object.fromEntries([...follows].filter(([path, value]) => (path.includes(".") || !isGiven(props, path)) && isOffered(path, value)));
	}
	function reading(state: Read, given: FormProps): Reading & { readonly waits: boolean } {
		const { drawn } = given;
		const props =
			drawn.files.size === 0
				? given
				: { ...given, row: Object.fromEntries(Object.entries(given.row).filter(([field]) => !(drawn.files.has(field) && drawn.names.has(field)))) };
		if (drawn.offers.size === 0 && drawn.files.size === 0 && drawn.asks.size === 0) {
			return { ...read(state, props), waits: false };
		}
		const before = read({ ...state, typed: {} }, props);
		const untouched = before.drafts;
		const hasPicked = Object.keys(state.typed).some((path) => drawn.offers.has(path));
		// A row that was put back holds a pick that is neither typed nor in the record.
		const { left, missing, waits } = unasked(state.typed, drawn, drawn.asks.size === 0 ? before : read(state, props));
		const now = read({ ...state, typed: hasPicked ? stillOffered(left, drawn, untouched) : left }, props);
		const wrong = { ...waits, ...unread(drawn, state.typed, props.row), ...now.wrong, ...unpicked(drawn, state.typed, untouched, now.drafts) };
		return { ...now, waits: Object.keys(waits).length > 0, wrong: Object.keys(wrong).length === 0 ? missing : wrong };
	}
	function rowOf({ row }: FormProps): Values {
		return Object.fromEntries(plan.flatMap(([field]) => (field in row ? [[field, row[field]]] : [])));
	}
	const makesIds = plan.some(([field, { start }]) => field === "id" && start !== undefined);
	function isNewEntry({ row }: Pick<FormProps, "row">): boolean {
		return makesIds && !("id" in row);
	}
	function isRecord(props: FormProps): boolean {
		return !isNewEntry(props) && (props.key !== "" || recordOf(plan, props.row) !== "");
	}
	function isWhole(props: Pick<FormProps, "row">): boolean {
		return !isNewEntry(props) && plan.every(([given, { kind, optional }]) => given in props.row || optional || kind === "constant");
	}
	function isGiven(props: Pick<FormProps, "row">, field: string): boolean {
		return !isNewEntry(props) && (field in props.row || (isWhole(props) && plan.some(([given]) => given === field)));
	}
	function savedInto(props: FormProps, input: Values, answer: unknown): Values {
		if (!isWhole(props)) {
			return {};
		}
		function given(values: Values) {
			return Object.fromEntries(Object.entries(values).filter(([field]) => isGiven(props, field)));
		}
		const sent = { ...Object.fromEntries(plan.filter(([field]) => isGiven(props, field)).map(([field]) => [field, undefined])), ...given(input) };
		const both = { ...sent, ...given(recordIn(plan, valuesIn(answer) ?? {})) };
		const { wrong } = reading({ lastSaved: both, start: defaultsOf(plan), stood: {}, typed: {} }, props);
		return recordOf(plan, both) === recordOf(plan, props.row) && Object.keys(wrong).length === 0 ? both : sent;
	}
	// A record that came during the save and says what stood there before it is an older one, so what was sent stands over it until the next.
	function sentInto(props: FormProps, typed: Values, before: Values): Values {
		const { input } = read({ lastSaved: {}, start: defaultsOf(plan), stood: {}, typed }, props);
		const fields = Object.keys(typed).map((path) => path.split(".")[0] ?? "");
		return Object.fromEntries(
			fields.filter((field) => isGiven(props, field) && Equal.equals(props.row[field], before[field])).map((field) => [field, input[field]]),
		);
	}
	function keyedAsSent(state: FormState, props: FormProps, field: string | null): string | null {
		return field && byKey(reading({ ...state, typed: state.sent?.typed ?? state.typed }, props).drafts, field);
	}
	function draftKey({ key, row }: Pick<FormProps, "key" | "row">): string {
		return [name, subject, recordOf(plan, row), key].join(" ");
	}
	function draftOn(props: FormProps, today: string, day: string): Omit<EarlierDay, "day"> | undefined {
		const fields = plan.filter(([field, each]) => isDay(each) && props.row[field] === today && props.drawn.names.has(field));
		const days = Object.fromEntries(fields.map(([field]) => [field, day]));
		return fields.length === 0 || isWhole(props) ? undefined : { days, name: draftKey({ key: props.key, row: { ...props.row, ...days } }) };
	}
	return {
		asksForDates: asksForDates(plan),
		changedOnly: (input: Values, untouched: Values) => changedOnly(plan, input, untouched),
		draftKey,
		earlierDays: (props: FormProps) => (now: number) => earlierDays((today, day) => draftOn(props, today, day), now),
		isGiven,
		isRecord,
		isWhole,
		keyedAsSent,
		name,
		plan,
		reading,
		recordIn: (props: Values) => recordIn(plan, props),
		rowOf,
		savedInto,
		sentInto,
		starting: () => defaultsOf(plan),
		unsettled: (state: Read, props: FormProps) => unsettled({ plan, read }, state, props),
	};
}
