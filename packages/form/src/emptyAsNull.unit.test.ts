import { Result, Schema, SchemaParser } from "effect";
import { expect, it } from "vitest";
import { emptyAsNull } from "#emptyAsNull.ts";

it("a trimmed optional finite number decodes blank or whitespace to null, never 0", () => {
	const schema = Schema.Trim.pipe(Schema.decodeTo(emptyAsNull(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString)))));
	const decode = SchemaParser.decodeUnknownResult(schema);
	const encode = SchemaParser.encodeResult(schema);
	expect(Result.getOrThrow(decode(""))).toBeNull();
	expect(Result.getOrThrow(decode("   "))).toBeNull();
	expect(Result.getOrThrow(decode(" 12 "))).toBe(12);
	expect(Result.isFailure(decode("abc"))).toBe(true);
	expect(Result.getOrThrow(encode(null))).toBe("");
	expect(Result.getOrThrow(encode(12))).toBe("12");
});
