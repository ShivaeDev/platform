import { Effect } from "effect";
import type { Model } from "effect/schema";
import { encodeGenerated } from "#generatedValues.ts";
import { valuesOf } from "#rowKey.ts";

// The columns a new row is stored with. A table with a version counts its edits, so each row starts at 0.
export function encodeInserted(model: Model.Any, versionColumn: string | undefined) {
	const encode = encodeGenerated(model.insert);
	const version = versionColumn === undefined ? {} : { [versionColumn]: 0 };
	return (input: unknown) => Effect.map(Effect.flatMap(encode(input), valuesOf), (row) => ({ ...row, ...version }));
}
