import { Option, Predicate, Schema } from "effect";
import { isRecent } from "@shivaedev/client/draftAge.ts";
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
		leftOut: Schema.Array(Schema.String),
		updatedAt: Schema.Number.check(
			Schema.makeFilter((updatedAt) => isRecent(updatedAt, now()) || "is older than the draft age limit or from the future"),
		),
		values: Schema.Unknown,
		version: Schema.Literal(1),
	});
	const decodeStored = Schema.decodeUnknownOption(Raw.pipe(Schema.decodeTo(Schema.fromJsonString(StoredDraft))));
	const decodeValues = Schema.decodeUnknownOption(Schema.toEncoded(schema), { disableChecks: true });
	function only(values: unknown, keeps: (name: string) => boolean = () => true) {
		return Object.fromEntries(Object.entries(Predicate.isObject(values) ? values : {}).filter(([name]) => keeps(name)));
	}
	function read(raw: string): Option.Option<StoredValues<TSchema["Encoded"]>> {
		return Option.flatMap(decodeStored(raw), ({ baseline, edited, leftOut, values }) => {
			const starts = only(initialValues, (name) => leftOut.includes(name));
			return Option.all({
				baseline: decodeValues({ ...starts, ...only(secrets.restore(baseline)) }),
				edited: Option.some(edited),
				values: decodeValues({ ...starts, ...only(secrets.restore(values)) }),
			});
		});
	}
	return {
		read,
		write: (baseline: TSchema["Encoded"], values: TSchema["Encoded"], edited: readonly string[]): Option.Option<string> => {
			const names = Object.keys({ ...only(baseline), ...only(values) });
			function without(leftOut: readonly string[]) {
				const kept = secrets.edited(edited).filter((name) => !leftOut.includes(name));
				const record = {
					baseline: secrets.omit(only(baseline, (name) => !leftOut.includes(name))),
					edited: kept,
					leftOut,
					revision: crypto.randomUUID(),
					updatedAt: now(),
					values: secrets.omit(only(values, (name) => !leftOut.includes(name))),
					version: 1,
				};
				return { kept, raw: Option.filter(encodeRecord(record), (raw) => Option.isSome(read(raw))) };
			}
			// JSON cannot hold a picked photo, and one long field can fill the limit, so such a field goes and the others stay.
			function rest() {
				return without(names.filter((name) => Option.isNone(without(names.filter((other) => other !== name)).raw)));
			}
			const whole = without([]);
			const stored = Option.isSome(whole.raw) ? whole : rest();
			return stored.kept.length === 0 ? Option.none() : stored.raw;
		},
	};
}
