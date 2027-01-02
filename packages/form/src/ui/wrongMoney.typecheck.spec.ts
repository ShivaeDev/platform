import { Effect, Schema } from "effect";
import { Cents } from "@shivaedev/money/cents.ts";
import { money } from "@shivaedev/money/money.ts";
import { form } from "#ui/form.ts";

const Fee = Schema.Struct({
	extras: Schema.Array(Cents),
	fee: Cents,
	old: Schema.optional(Schema.NullOr(Cents.check(Schema.isGreaterThan(0)))),
});
const change = { name: "changeFee", payload: Fee, run: (_input: typeof Fee.Type) => Effect.void };

form(change, (fee, { save }) => [
	// @ts-expect-error A box for an amount says its currency.
	fee.fee("Fee"),
	// @ts-expect-error Also where it may be empty.
	fee.old("Before"),
	// @ts-expect-error And for each of several.
	fee.extras("Extras"),
	// @ts-expect-error The sign at the label comes from money(…).
	fee.fee("Fee", (cents: number) => `€${cents / 100}`),
	save("Save"),
]);
form(change, (fee, { save }) => [
	fee.fee("Fee", money("EUR"), { hint: "For a year" }),
	fee.old("Before", money("EUR")),
	fee.extras("Extras", money("EUR")),
	save("Save"),
]);

const Members = Schema.Struct({ members: Schema.Array(Schema.Struct({ fee: Cents })) });
const add = { name: "addMembers", payload: Members, run: (_input: typeof Members.Type) => Effect.void };
form(add, (club, { save }) => [
	club.members.fromFile("Your list", (member) => [
		// @ts-expect-error A column of a file says its currency too.
		member.fee("Fee"),
	]),
	save("Save"),
]);
form(add, (club, { save }) => [club.members.fromFile("Your list", (member) => [member.fee("Fee", money("EUR"))]), save("Save")]);
