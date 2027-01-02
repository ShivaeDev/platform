import { type Cell, isMarked, valueIn } from "#ui/sheet/Cell.ts";
import { SHARED } from "#ui/sheet/cells/readText.ts";
import type { Typed } from "#ui/sheet/cells/Typed.ts";
import { readNumber } from "#ui/sheet/written/readNumber.ts";
import type { Writing } from "#ui/sheet/written/Writing.ts";

const CURRENCIES = new Map<string, readonly string[]>();
const LONGEST = 60;

function namesOf(currency: string) {
	const names =
		CURRENCIES.get(currency)
		?? (["code", "symbol", "narrowSymbol", "name"] as const).flatMap((currencyDisplay) =>
			new Intl.NumberFormat("en", { currency, currencyDisplay, maximumFractionDigits: 0, style: "currency" })
				.formatToParts(1)
				.flatMap(({ type, value }) => (type === "currency" ? [value.toLowerCase()] : [])),
		);
	CURRENCIES.set(currency, names);
	return names;
}

// What may stand before or after an amount. One in another currency keeps its name, so it is no number and never comes in as ours.
function withoutCurrency(text: string, currency: string) {
	const given = text.trim().toLowerCase();
	const { amount = "", minus = "" } = /^(?<minus>[-−–]?)\s*(?<amount>.*)$/su.exec(given)?.groups ?? {};
	for (const name of namesOf(currency)) {
		if (given.endsWith(name)) {
			return given.slice(0, -name.length);
		}
		if (amount.startsWith(name)) {
			return minus + amount.slice(name.length).trim();
		}
	}
	return given;
}

// 12.50 in the file are 1250 cents in the row.
export function readMoney(cell: Cell, writing: Writing, currency: string): Typed {
	const value = valueIn(cell);
	if (isMarked(cell) && cell.shared === true) {
		return { wrong: SHARED };
	}
	const text = String(value);
	const wrong = `Write an amount in ${currency}`;
	const isForeign = isMarked(cell) && cell.currency !== undefined && !namesOf(currency).includes(cell.currency.toLowerCase());
	if (text.length > LONGEST || isForeign) {
		return { wrong };
	}
	const read = typeof value === "number" ? { text } : readNumber(withoutCurrency(text, currency), writing);
	if ("wrong" in read) {
		return read;
	}
	if (read.text === "") {
		return { typed: "" };
	}
	const { maximumFractionDigits = 2 } = new Intl.NumberFormat("en", { currency, style: "currency" }).resolvedOptions();
	const units = Number(read.text) * 10 ** maximumFractionDigits;
	const whole = Math.round(units);
	return Math.abs(units - whole) < 1e-6 ? { typed: String(whole) } : { wrong: `${wrong} with at most ${maximumFractionDigits} decimals` };
}
