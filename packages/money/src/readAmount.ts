import { Result } from "effect";
import { Cents } from "#cents.ts";
import type { Mark } from "#decimalMark.ts";
import type { Money } from "#money.ts";
import { readNumber } from "#readNumber.ts";

const DIGITS_AND_MARKS = /[\d.,'’\s+\-−–]/gu;

function signOf(currency: string, currencyDisplay: "narrowSymbol" | "symbol"): string | undefined {
	return new Intl.NumberFormat("en", { currency, currencyDisplay, style: "currency" }).formatToParts(0).find(({ type }) => type === "currency")
		?.value;
}

// An amount out of a file, such as the statement of a bank, where the caller knows the mark before the cents and the currency of the account.
export function readAmount(text: string, decimal: Mark, { currency, unit }: Money): Result.Result<Cents, "no amount" | "other currency" | "unclear"> {
	const written = text.replaceAll(DIGITS_AND_MARKS, "");
	const known = new Set(["", currency, unit, signOf(currency, "symbol"), signOf(currency, "narrowSymbol")]);
	return Result.flatMap(readNumber(text, decimal), (cents) =>
		known.has(written) ? Result.succeed(Cents.make(cents)) : Result.fail("other currency"),
	);
}
