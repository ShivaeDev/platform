import { Option, Schema } from "effect";

const DAY_MS = 24 * 60 * 60 * 1000;
export const DRAFT_DAYS = 7;

const Dated = Schema.fromJsonString(Schema.Struct({ days: Schema.optionalKey(Schema.Number), updatedAt: Schema.Number }));
const decodeDated = Schema.decodeUnknownOption(Dated);

export function isRecent(updatedAt: number, now: number, days = DRAFT_DAYS): boolean {
	const age = now - updatedAt;
	return age >= 0 && age <= days * DAY_MS;
}

export function isRecentDraft(raw: string, now: number): boolean {
	return Option.exists(decodeDated(raw), ({ days, updatedAt }) => isRecent(updatedAt, now, days));
}
