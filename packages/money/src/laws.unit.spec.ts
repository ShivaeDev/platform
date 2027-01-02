import { Arbitrary, Effect, Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { Cents, roundCents, splitCents, sumCents } from "#cents.ts";
import { centsText } from "#centsText.ts";
import { certainMark, decimalMark } from "#decimalMark.ts";
import { Currency, money } from "#money.ts";
import { readAmount } from "#readAmount.ts";
import { readNumber } from "#readNumber.ts";

const Locale = Schema.Literals([
	"en-US",
	"en-GB",
	"en-IN",
	"en-ZA",
	"de-DE",
	"de-AT",
	"de-CH",
	"fr-FR",
	"fr-CH",
	"es-ES",
	"es-MX",
	"it-IT",
	"pt-PT",
	"pt-BR",
	"nl-NL",
	"pl-PL",
	"cs-CZ",
	"hu-HU",
	"ro-RO",
	"sv-SE",
	"nb-NO",
	"da-DK",
	"fi-FI",
	"tr-TR",
	"uk-UA",
	"ru-RU",
	"hi-IN",
	"id-ID",
	"th-TH",
	"ja-JP",
	"zh-TW",
	"he-IL",
	"ko-KR",
	"el-GR",
	"bg-BG",
	"et-EE",
	"lv-LV",
	"sl-SI",
]);
// Ten million million are more than any sum, and a number still writes them to the cent.
const Amount = Cents.check(Schema.isBetween({ maximum: 1e15, minimum: -1e15 }));
const Typed = Schema.String.check(Schema.isPattern(/^[+-]?[0-9]{1,3}[., ']?[0-9]{0,3}[., ']?[0-9]{0,3}-?$/u));
const Parts = Schema.NonEmptyArray(Schema.Int.check(Schema.isBetween({ maximum: 500_000, minimum: 1 })));

function holds<A, I>(given: Schema.Codec<A, I>, law: (given: A) => boolean) {
	const checked = Effect.runSync(Arbitrary.checkEffect(Arbitrary.schema(given), law, { runs: 3000 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
}
function read(text: string, mark?: "," | ".") {
	return Result.getOrUndefined(readNumber(text, mark));
}

describe("reading what somebody wrote", () => {
	it("gives back every amount that money wrote, in each currency and language", () =>
		holds(
			Schema.Struct({ cents: Amount, currency: Currency, locale: Locale }),
			({ cents, currency, locale }) => read(money(currency, { locale })(cents), decimalMark(locale)) === cents,
		));

	it("gives back every amount that stands in a field, which in German is 1234,50", () => {
		const German = centsText(",", ",");
		expect([-123_450, 5].map((cents) => Schema.encodeSync(German)(cents))).toStrictEqual(["-1234,50", "0,05"]);
		holds(Amount, (cents) => Schema.decodeSync(German)(Schema.encodeSync(German)(cents)) === cents);
	});

	it("gives the right amount or none where the writer and the reader have two languages", () =>
		holds(Schema.Struct({ cents: Amount, digits: Schema.Literals([0, 1, 2]), from: Locale, to: Locale }), ({ cents, digits, from, to }) => {
			const step = 10 ** (2 - digits);
			const rounded = Math.round(cents / step) * step;
			const text = new Intl.NumberFormat(from, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(rounded / 100);
			return [rounded, undefined].includes(read(text, decimalMark(to)));
		}));

	it("gives one amount or none for any text, whatever the decimal mark", () =>
		holds(Typed, (text) => new Set([read(text), read(text, "."), read(text, ",")].filter((cents) => cents !== undefined)).size <= 1));

	it("takes one mark with three digits behind it for thousands only where it cannot stand before cents", () => {
		expect([read("1,234", "."), read("1.234", "."), read("1.234", ","), read("1.234")]).toStrictEqual([123_400, undefined, 123_400, undefined]);
	});

	it("takes no francs for euros out of a file", () => {
		const euros = money("EUR", { locale: "de" });
		const texts = ["1.234,50", "1.234,50 €", "EUR 12,00-", "CHF 500,00", "$12", "1,234", "twelve"];
		expect(texts.map((text) => Result.merge(readAmount(text, ",", euros)))).toStrictEqual([
			123_450,
			123_450,
			-1200,
			"other currency",
			"other currency",
			"unclear",
			"no amount",
		]);
	});

	it("knows its own currency in each language, and what people write for it", () => {
		holds(
			Schema.Struct({ currency: Currency, locale: Locale }),
			({ currency, locale }) => !money(currency, { locale }).isForeign(money(currency, { locale })(1250)),
		);
		const written = [
			["EUR", "12", "12 euros", "12 Eur", "€12"],
			["USD", "US$12", "12 $US"],
			["SEK", "12 kr.", "12 Skr"],
			["INR", "Rs. 12"],
			["CAD", "C$12", "$12"],
		] as const;
		expect(written.flatMap(([currency, ...texts]) => texts.filter(money(currency).isForeign))).toStrictEqual([]);
		expect(["$12", "12 zł", "£12", "12 CHF", "₩12"].filter((text) => !money("EUR").isForeign(text))).toStrictEqual([]);
		expect(money("SEK").isForeign("12 Nkr")).toBe(true);
	});

	it("is certain of a thousand only where each language of the person parts thousands alike", () => {
		expect([["en-US", "en"], ["de-DE"], ["en-US", "de-DE"], ["de-CH"], ["pl-PL"]].map(certainMark)).toStrictEqual([
			".",
			",",
			undefined,
			undefined,
			undefined,
		]);
	});

	it("asks with both amounts that 1.234 could be", () => {
		const English = centsText(".", ".");
		expect(() => Schema.decodeSync(English)("-1.234")).toThrow("Enter -1234.00 or -1.23");
	});

	it("does not keep a server busy with a stranger's long text", () => {
		const from = performance.now();
		expect(read(`-${" ".repeat(20_000)}x`, ".")).toBeUndefined();
		expect(performance.now() - from).toBeLessThan(200);
	});

	it("takes no amount from what would lose a sign, a digit or a word", () => {
		const texts = ["1.234,56-", "12,-", "+12.50", "0.125", "012,345", "12 MIO", "12k", "-12-", "12,345,6"];
		expect(texts.map((text) => read(text, ","))).toStrictEqual([-123_456, 1200, 1250, ...Array.from({ length: 6 })]);
	});
});

it("money writes an amount for the reader of each language", () => {
	expect(["en", "de"].map((locale) => money("EUR", { locale })(123_450))).toStrictEqual(["€1,234.50", "1.234,50\u00a0€"]);
});

describe("rounding to a cent", () => {
	it("rounds a half away from zero, whatever a multiplication left behind", () => {
		expect([1.005 * 100, 2.5, -2.5, 8.5 * 1999, -0.4].map(roundCents)).toStrictEqual([101, 3, -3, 16_992, 0]);
	});
});

describe("parting an amount", () => {
	it("stops where nobody takes a part, and loses nothing in silence", () => {
		expect(() => splitCents(Cents.make(1001), [0, 0])).toThrow();
	});

	it("gives the odd cent to the first", () => {
		expect(splitCents(Cents.make(1001), [1, 1])).toStrictEqual([501, 500]);
	});

	it("adds up to the whole, each part within a cent of what is fair", () =>
		holds(Schema.Struct({ amount: Amount, parts: Parts }), ({ amount, parts }) => {
			const all = parts.reduce((sum, part) => sum + part, 0);
			const shares = splitCents(amount, parts);
			return sumCents(shares) === amount && shares.every((share, index) => Math.abs(share - amount * ((parts[index] ?? 0) / all)) < 1.5);
		}));

	it("of a refund takes back from each what the amount took", () =>
		holds(Schema.Struct({ amount: Amount, parts: Parts }), ({ amount, parts }) => {
			const back = splitCents(Cents.make(-amount), parts);
			return splitCents(amount, parts).every((share, index) => share + (back[index] ?? 0) === 0);
		}));
});
