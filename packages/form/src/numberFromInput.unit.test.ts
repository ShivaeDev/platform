import { expect, it } from "@effect/vitest";
import { Result, Schema } from "effect";
import { NumberFromInput, OptionalNumberFromInput } from "#numberFromInput.ts";

const Grams = Schema.Finite.check(Schema.isBetween({ maximum: 500, minimum: 0 }, { message: "Enter 0 to 500 g" }));

function read<A>(schema: Schema.Codec<A, string>, text: string) {
	return Result.mapError(Schema.decodeResult(schema)(text), (error) => error.message);
}

it("a number input refuses a blank and takes the limits of the model's own schema", () => {
	const Weight = NumberFromInput.pipe(Schema.decodeTo(Grams));

	expect(read(Weight, " 12.5 ")).toStrictEqual(Result.succeed(12.5));
	expect(read(Weight, "0")).toStrictEqual(Result.succeed(0));
	expect(Result.isFailure(read(Weight, " "))).toBe(true);
	expect(read(Weight, "501")).toStrictEqual(Result.fail("Enter 0 to 500 g"));
});

it("an optional number input reads a blank as null and shows null as a blank", () => {
	const Weight = OptionalNumberFromInput.pipe(Schema.decodeTo(Schema.NullOr(Grams)));

	expect(read(Weight, " ")).toStrictEqual(Result.succeed(null));
	expect(read(Weight, "0")).toStrictEqual(Result.succeed(0));
	expect(Result.isFailure(read(Weight, "a dozen"))).toBe(true);
	expect(read(Weight, "501")).toStrictEqual(Result.fail("Enter 0 to 500 g"));
	expect(Schema.encodeSync(Weight)(null)).toBe("");
	expect(Schema.encodeSync(Weight)(12.5)).toBe("12.5");
});
