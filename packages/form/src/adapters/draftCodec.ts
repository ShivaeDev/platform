import { Option, Schema } from "effect";
import type { PersistedDraftConfig, StoredValues } from "#persistence.ts";

function byteLength(raw: string) {
	return new TextEncoder().encode(raw).byteLength;
}

function positive(value: number) {
	return Number.isFinite(value) && value > 0;
}

export function draftCodec<TSchema extends Schema.Constraint>(schema: TSchema, config: PersistedDraftConfig) {
	const maxAgeMs = config.maxAgeMs ?? 7 * 24 * 60 * 60 * 1000;
	const maxBytes = config.maxBytes ?? 256 * 1024;
	const session = config.session?.id ?? "";
	const StoredDraft = Schema.Struct({
		baseline: Schema.Unknown,
		edited: Schema.Array(Schema.String),
		session: Schema.String.check(Schema.makeFilter((owner) => owner === session || "belongs to another editing session")),
		updatedAt: Schema.Number.check(
			Schema.makeFilter((updatedAt) => {
				const age = config.now() - updatedAt;
				return (positive(maxAgeMs) && age >= 0 && age <= maxAgeMs) || "is older than the draft age limit or from the future";
			}),
		),
		values: Schema.Unknown,
		version: Schema.Literal(1),
	});
	const Raw = Schema.String.check(
		Schema.makeFilter((raw) => (positive(maxBytes) && byteLength(raw) <= maxBytes) || "exceeds the draft size limit", undefined, true),
	);
	const decodeStored = Schema.decodeUnknownOption(Raw.pipe(Schema.decodeTo(Schema.fromJsonString(StoredDraft))));
	const encodeRecord = Schema.encodeUnknownOption(Schema.fromJsonString(Schema.Unknown));
	const decodeValues = Schema.decodeUnknownOption(Schema.toEncoded(schema), { disableChecks: true });
	function read(raw: string): Option.Option<StoredValues<TSchema["Encoded"]>> {
		return Option.flatMap(decodeStored(raw), (stored) =>
			Option.all({ baseline: decodeValues(stored.baseline), edited: Option.some(stored.edited), values: decodeValues(stored.values) }),
		);
	}
	return {
		read,
		write: (baseline: TSchema["Encoded"], values: TSchema["Encoded"], edited: readonly string[]): Option.Option<string> =>
			Option.filter(encodeRecord({ baseline, edited, revision: crypto.randomUUID(), session, updatedAt: config.now(), values, version: 1 }), (raw) =>
				Option.isSome(read(raw)),
			),
	};
}
