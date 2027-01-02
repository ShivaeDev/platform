import { Number, Schema } from "effect";
import { centsText } from "#centsText.ts";
import { certainMark, decimalMark } from "#decimalMark.ts";

export const Cents = Schema.Int.annotate({
	asText: centsText(decimalMark(), certainMark([undefined, ...navigator.languages])),
	description: "An amount of money, counted in cents: 1250 is 12.50",
	expected: "an amount in whole cents, such as 1250 for 12.50, and roundCents makes one of parts of a cent",
}).pipe(Schema.brand("@shivaedev/money/Cents"));
export type Cents = typeof Cents.Type;

export function sumCents(amounts: Iterable<Cents>): Cents {
	return Cents.make(Number.sumAll(amounts));
}

// A multiplication leaves digits that are no part of the amount: 1.005 * 100 is 100.49999999999999. A half goes away from zero.
export function roundCents(cents: number): Cents {
	return Cents.make(Math.sign(cents) * Math.round(globalThis.Number(Math.abs(cents).toPrecision(15))) + 0);
}

const Whole = Schema.Finite.check(Schema.isGreaterThan(0, { message: "Somebody has to pay: splitCents(amount, [1, 1])" }));
type Shares<Parts extends readonly number[]> = { readonly [Each in keyof Parts]: Cents };

// Rounds where one share ends and the next begins, and not each share, so that the last one ends at the whole amount.
export function splitCents<const Parts extends readonly number[]>(amount: Cents, parts: Parts): Shares<Parts>;
export function splitCents(amount: Cents, parts: readonly number[]): readonly Cents[] {
	const whole = Whole.make(Number.sumAll(parts));
	const marks = parts.map((_, index) => Math.round(Math.abs(amount) * (Number.sumAll(parts.slice(0, index + 1)) / whole)));
	return marks.map((mark, index) => Cents.make(Math.sign(amount) * (mark - (marks[index - 1] ?? 0)) + 0));
}
