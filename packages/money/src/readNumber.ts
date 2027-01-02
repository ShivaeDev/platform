import { Result } from "effect";
import type { Mark } from "#decimalMark.ts";
import { Currency } from "#money.ts";

// Only words that are known as money, or "12 MIO" would be twelve.
const MONEY = String.raw`[A-Z]{0,3}\p{Sc}[A-Z]{0,3}|${Currency.literals.join("|")}|euros?|[DNS]?kr\.?|zł|Kč|Ft|lei|Rs\.?|Rp|R|元|щ\.д\.`;
const SIGN = "[-−–]?";
const AMOUNT = new RegExp(
	String.raw`^(?<first>${SIGN}|\+)\s*(?:${MONEY})?\s*(?<late>${SIGN})\s*(?<number>[\d.,](?:[\d.,'’\s]*[\d.,])?)(?:(?<=\d[.,])[-–])?\s*(?:${MONEY})?\s*(?<last>${SIGN})$`,
	"iu",
);
const NUMBER = /^(?<whole>[1-9]\d{0,2}(?<group>[.,'’\s])(?:\d{2,3}\k<group>)*\d{3}|\d+|(?=[.,]\d))(?:(?<mark>[.,])(?<cents>\d{0,2}))?$/u;
const LONGEST = 40;
const ONE_MARK = /^\d{1,3}(?<mark>[.,])\d{3}$/u;

// One mark with three digits behind it is a thousand in one language and a bit more than
// one in the next. Without a `decimal` nobody can tell, and with one it has to be the other mark.
export function readNumber(text: string, decimal?: Mark): Result.Result<number, "no amount" | "unclear"> {
	const found = text.length > LONGEST ? undefined : AMOUNT.exec(text.replaceAll(/[\u200e\u200f]/gu, "").trim())?.groups;
	const number = found?.number ?? "";
	const mark = ONE_MARK.exec(number)?.groups?.mark;
	if (mark !== undefined && (decimal === undefined || mark === decimal)) {
		return Result.fail("unclear");
	}
	const parts = NUMBER.exec(number)?.groups;
	const cents = Number(`${parts?.whole?.replaceAll(/\D/gu, "")}${(parts?.cents ?? "").padEnd(2, "0")}`);
	const signs = `${found?.first}${found?.late}${found?.last}`;
	if (parts === undefined || (parts.group !== undefined && parts.group === parts.mark) || signs.length > 1 || !Number.isSafeInteger(cents)) {
		return Result.fail("no amount");
	}
	return Result.succeed(signs === "" || signs === "+" || cents === 0 ? cents : -cents);
}
