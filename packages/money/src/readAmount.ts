import { Result } from "effect";
import { Cents } from "#cents.ts";
import type { Mark } from "#decimalMark.ts";
import type { Money } from "#money.ts";
import { readNumber } from "#readNumber.ts";

// An amount out of a file, such as the statement of a bank, where the caller knows the mark before the cents and the currency of the account.
export function readAmount(text: string, decimal: Mark, { isForeign }: Money): Result.Result<Cents, "no amount" | "other currency" | "unclear"> {
	return Result.flatMap(readNumber(text, decimal), (cents) => (isForeign(text) ? Result.fail("other currency") : Result.succeed(Cents.make(cents))));
}
