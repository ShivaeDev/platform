import { Equal, Option, Schema } from "effect";
import { type Group, Values } from "#ui/schema/Plan.ts";
import { withWhole } from "#ui/schema/withWhole.ts";
import { isInside } from "#ui/state/Drawn.ts";

export const TypedOver = Schema.Record(Schema.String, Schema.Array(Schema.Number));
export const Draft = Schema.Struct({ byHand: Schema.Array(Schema.String), start: Values, typed: Values, typedOver: TypedOver });
export type Draft = typeof Draft.Type;

export const NO_DRAFT: Draft = { byHand: [], start: {}, typed: {}, typedOver: {} };

// Opening a form writes its text again, so `updatedAt` does not tell when somebody began.
const StoredDraft = Schema.fromJsonString(
	Schema.Struct({ ...Draft.fields, began: Schema.optionalKey(Schema.Number), typedOver: Schema.optionalKey(TypedOver), updatedAt: Schema.Number }),
);
const decode = Schema.decodeUnknownOption(StoredDraft);

export function storedDraft(raw: string | null): Draft {
	return { ...NO_DRAFT, ...Option.getOrUndefined(decode(raw)) };
}

export function beganAt(raw: string | null): number | undefined {
	const stored = Option.getOrUndefined(decode(raw));
	return stored?.began ?? stored?.updatedAt;
}

export function encoded(draft: Draft, updatedAt: number, began = updatedAt): string | null {
	return Object.keys(draft.typed).length === 0 ? null : JSON.stringify({ ...draft, began, updatedAt });
}

// Two forms on one page may ask for different fields of the same record. Each one keeps the text of the other.
export function withDraft(
	plan: Group,
	raw: string | null,
	{ byHand, start, typed, typedOver }: Draft,
	shown: ReadonlySet<string>,
	now: number,
): string | null {
	const before = storedDraft(raw);
	const others = Object.fromEntries(
		Object.entries(before.typed).filter(([path]) => before.byHand.includes(path) && ![...shown].some((name) => isInside(path, name))),
	);
	const next: Draft = {
		byHand: [...new Set([...Object.keys(others), ...byHand])],
		start: Object.keys(typed).length === 0 ? before.start : { ...before.start, ...start },
		typed: { ...withWhole(plan, others, before.typed), ...typed },
		typedOver: { ...before.typedOver, ...typedOver },
	};
	return encoded(next, now, beganAt(raw));
}

export function withoutSent(plan: Group, raw: string | null, sent: Values, now: number): string | null {
	const { byHand, typed, typedOver } = storedDraft(raw);
	const left = Object.fromEntries(Object.entries(typed).filter(([path, value]) => !Equal.equals(value, sent[path])));
	return encoded({ byHand, start: {}, typed: withWhole(plan, left, typed), typedOver }, now, beganAt(raw));
}
