import { Schema } from "effect";
import { isForeign } from "#isForeign.ts";

// The currencies whose amounts have two digits behind the mark. Yen have none and dinars three, so `Cents` cannot hold them.
export const Currency = Schema.Literals([
	"AED",
	"ARS",
	"AUD",
	"BRL",
	"CAD",
	"CHF",
	"CNY",
	"COP",
	"CZK",
	"DKK",
	"EGP",
	"EUR",
	"GBP",
	"HKD",
	"HUF",
	"IDR",
	"ILS",
	"INR",
	"KES",
	"MAD",
	"MXN",
	"MYR",
	"NGN",
	"NOK",
	"NZD",
	"PEN",
	"PHP",
	"PKR",
	"PLN",
	"RON",
	"RSD",
	"SAR",
	"SEK",
	"SGD",
	"THB",
	"TRY",
	"TWD",
	"UAH",
	"USD",
	"ZAR",
]);
export type Currency = typeof Currency.Type;

export interface Money {
	readonly currency: Currency;
	readonly isForeign: (text: string) => boolean;
	readonly unit: string;
	(cents: number): string;
}

const made = new Map<string, Money>();

function make(currency: Currency, locale: string | undefined): Money {
	const format = new Intl.NumberFormat(locale, {
		currency,
		maximumFractionDigits: 2,
		minimumFractionDigits: 2,
		signDisplay: "negative",
		style: "currency",
	});
	const unit = format.formatToParts(0).find(({ type }) => type === "currency")?.value ?? currency;
	return Object.assign((cents: number) => format.format(cents / 100), {
		currency,
		isForeign: (text: string) => isForeign(text, currency, unit),
		unit,
	});
}

// A format takes a hundred times as long to make as to use, and a table with a currency in each row asks for one per row and draw.
export function money(currency: Currency, { locale }: { readonly locale?: string } = {}): Money {
	const key = `${currency} ${locale}`;
	const known = made.get(key) ?? make(currency, locale);
	made.set(key, known);
	return known;
}
