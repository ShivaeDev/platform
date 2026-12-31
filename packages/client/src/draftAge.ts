import { Option, Schema } from "effect";

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const Dated = Schema.fromJsonString(Schema.Struct({ updatedAt: Schema.Number }));
const decodeDated = Schema.decodeUnknownOption(Dated);

export function isRecent(updatedAt: number, now: number): boolean {
	const age = now - updatedAt;
	return age >= 0 && age <= MAX_AGE_MS;
}

export function isRecentDraft(raw: string, now: number): boolean {
	return Option.exists(decodeDated(raw), ({ updatedAt }) => isRecent(updatedAt, now));
}
