import { Schema } from "effect";
import { expect, it } from "vitest";
import { ReceiptBatchSize } from "#server/ReceiptBatchSize.ts";

const decode = Schema.decodeUnknownSync(ReceiptBatchSize);

it.each([0, -1, 1.5, Number.NaN])("refuses batch size %s", (batchSize) => {
	expect(() => decode(batchSize)).toThrow(Schema.SchemaError);
});

it.each([1, 1000])("accepts batch size %s", (batchSize) => {
	expect(decode(batchSize)).toBe(batchSize);
});
