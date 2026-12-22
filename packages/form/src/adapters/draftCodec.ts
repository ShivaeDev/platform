import { Option, Schema } from "effect";
import { isRecent } from "#draftAge.ts";
import { draftSecrets } from "#draftSecrets.ts";
import type { StoredValues } from "#persistence.ts";

const MAX_BYTES = 256 * 1024;

const Raw = Schema.String.check(
	Schema.makeFilter((raw) => new TextEncoder().encode(raw).byteLength <= MAX_BYTES || "exceeds the draft size limit", undefined, true),
);
const encodeRecord = Schema.encodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

export function draftCodec<TSchema extends Schema.Constraint>(schema: TSchema, now: () => number, initialValues: TSchema["Encoded"]) {
	const secrets = draftSecrets(schema, initialValues);
	const StoredDraft = Schema.Struct({
		baseline: Schema.Unknown,
		edited: Schema.Array(Schema.String),
		updatedAt: Schema.Number.check(
			Schema.makeFilter((updatedAt) => isRecent(updatedAt, now()) || "is older than the draft age limit or from the future"),
		),
		values: Schema.Unknown,
		version: Schema.Literal(1),
	});
	const decodeStored = Schema.decodeUnknownOption(Raw.pipe(Schema.decodeTo(Schema.fromJsonString(StoredDraft))));
	const decodeValues = Schema.decodeUnknownOption(Schema.toEncoded(schema), { disableChecks: true });
	function read(raw: string): Option.Option<StoredValues<TSchema["Encoded"]>> {
		return Option.flatMap(decodeStored(raw), (stored) =>
			Option.all({
				baseline: decodeValues(secrets.restore(stored.baseline)),
				edited: Option.some(stored.edited),
				values: decodeValues(secrets.restore(stored.values)),
			}),
		);
	}
	return {
		read,
		write: (baseline: TSchema["Encoded"], values: TSchema["Encoded"], edited: readonly string[]): Option.Option<string> => {
			const kept = secrets.edited(edited);
			const record = {
				baseline: secrets.omit(baseline),
				edited: kept,
				revision: crypto.randomUUID(),
				updatedAt: now(),
				values: secrets.omit(values),
				version: 1,
			};
			return Option.filter(kept.length === 0 ? Option.none() : encodeRecord(record), (raw) => Option.isSome(read(raw)));
		},
	};
}
