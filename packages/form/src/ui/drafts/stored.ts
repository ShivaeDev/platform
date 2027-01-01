import { Equal, Option, Schema } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

const Kept = Schema.Record(Schema.String, Schema.Unknown);

export const TypedOver = Schema.Record(Schema.String, Schema.Array(Schema.Number));
export const Draft = Schema.Struct({ byHand: Schema.Array(Schema.String), start: Kept, typed: Kept, typedOver: TypedOver });
export type Draft = typeof Draft.Type;

export const NO_DRAFT: Draft = { byHand: [], start: {}, typed: {}, typedOver: {} };

const StoredDraft = Schema.fromJsonString(Schema.Struct({ ...Draft.fields, typedOver: Schema.optionalKey(TypedOver), updatedAt: Schema.Number }));
const decode = Schema.decodeUnknownOption(StoredDraft);

export function storedDraft(raw: string | null): Draft {
	return { ...NO_DRAFT, ...Option.getOrUndefined(decode(raw)) };
}

function encoded(draft: Draft, updatedAt: number): string | null {
	return Object.keys(draft.typed).length === 0 ? null : JSON.stringify({ ...draft, updatedAt });
}

// Two forms on one page may ask for different fields of the same record. Each one keeps the text of the other.
export function withDraft(raw: string | null, { byHand, start, typed, typedOver }: Draft, shown: ReadonlySet<string>, now: number): string | null {
	const before = storedDraft(raw);
	const others = Object.fromEntries(
		Object.entries(before.typed).filter(([path]) => before.byHand.includes(path) && ![...shown].some((name) => isInside(path, name))),
	);
	const next: Draft = {
		byHand: [...new Set([...Object.keys(others), ...byHand])],
		start: Object.keys(typed).length === 0 ? before.start : { ...before.start, ...start },
		typed: { ...others, ...typed },
		typedOver: { ...before.typedOver, ...typedOver },
	};
	return encoded(next, now);
}

export function withoutSent(raw: string | null, sent: Values, now: number): string | null {
	const { byHand, typed, typedOver } = storedDraft(raw);
	const left = Object.fromEntries(Object.entries(typed).filter(([path, value]) => !Equal.equals(value, sent[path])));
	return encoded({ byHand, start: {}, typed: left, typedOver }, now);
}
