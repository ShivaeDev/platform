import { type Cents, sumCents } from "#cents.ts";
import { money } from "#money.ts";

// @ts-expect-error Yen have no cents.
money("JPY");
// @ts-expect-error An amount that nobody checked may be euros.
export const rent: Cents = 12.5;
// @ts-expect-error An amount that nobody checked may be euros.
sumCents([12.5]);
