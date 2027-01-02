import { expect, it } from "@effect/vitest";
import { Result, Schema, SchemaParser } from "effect";
import { formatIssue } from "#formatIssue.ts";
import { NumberFromInput } from "#NumberFromInput.ts";

const Limits = Schema.Int.check(Schema.isBetween({ maximum: 10_000, minimum: 500 }, { unit: "mL" }));
const Goal = Schema.Struct({
	amount: NumberFromInput.pipe(Schema.decodeTo(Limits)),
	email: Schema.String.check(Schema.isPattern(/@/u, { message: "Enter an email address" })),
	name: Schema.Trimmed.check(Schema.isMaxLength(20)),
});

function told(input: typeof Goal.Encoded) {
	return Result.match(SchemaParser.decodeUnknownResult(Goal, { errors: "all" })(input), {
		onFailure: (issue) => Object.fromEntries(formatIssue(issue).issues.map(({ message, path }) => [path?.join("."), message])),
		onSuccess: () => ({}),
	});
}

it("a check without a message tells a person what to enter, and the schema's own message wins", () => {
	expect(told({ amount: "3", email: "ada", name: "Ada " })).toStrictEqual({
		amount: "Enter 500 to 10,000 mL",
		email: "Enter an email address",
		name: "Leave out the space at the start or end",
	});
	expect(told({ amount: "750.5", email: "ada@demo.test", name: "A name that goes on and on" })).toStrictEqual({
		amount: "Enter a whole number",
		name: "Enter at most 20 characters",
	});
	expect(told({ amount: "a lot", email: "ada@demo.test", name: "Ada" })).toStrictEqual({ amount: "Enter a number" });
});
