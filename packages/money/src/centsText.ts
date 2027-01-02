import { Effect, Result, Schema, SchemaIssue, SchemaTransformation } from "effect";
import type { Mark } from "#decimalMark.ts";
import { readNumber } from "#readNumber.ts";

// How a person types an amount where `mark` stands before the cents. Only a `certain` one tells that 1,234 is a thousand.
export function centsText(mark: Mark, certain: Mark | undefined) {
	function write(cents: number): string {
		const digits = String(Math.abs(cents)).padStart(3, "0");
		return `${cents < 0 ? "-" : ""}${digits.slice(0, -2)}${mark}${digits.slice(-2)}`;
	}
	function either(text: string): string {
		const thousands = Result.getOrElse(readNumber(text.replace(/[.,]/u, "")), () => 0);
		return `Enter ${write(thousands)} or ${write(Math.round(thousands / 1000))}`;
	}
	return Schema.String.pipe(
		Schema.decodeTo(
			Schema.Number,
			SchemaTransformation.transformEffect({
				decode: (text, options) =>
					Result.match(readNumber(text, certain), {
						onFailure: (why) => {
							const message = why === "unclear" ? either(text) : `Enter an amount such as ${write(1250)}`;
							return Effect.fail(new SchemaIssue.InvalidValue({ message }, text, options));
						},
						onSuccess: Effect.succeed,
					}),
				encode: (cents) => Effect.succeed(write(cents)),
			}),
		),
	);
}
