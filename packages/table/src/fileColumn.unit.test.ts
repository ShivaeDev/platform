import { expect, it } from "vitest";
import { fileColumn } from "#fileColumn.ts";

function inFile(shown: (value: number) => string, ...values: readonly number[]) {
	return fileColumn(values.map((value) => ({ content: "", text: shown(value), value })));
}

it("a number is a number in the file, and looks there as it does in the table", () => {
	const euros = new Intl.NumberFormat("de-DE", { currency: "EUR", style: "currency" });
	expect(inFile((cents) => euros.format(cents / 100), 1250, 123_450, 0)).toStrictEqual(
		[12.5, 1234.5, 0].map((value) => ({ format: '#,##0.00"\u00A0€"', value })),
	);
	expect(inFile((share) => `${share * 100}%`, 0.125, 1)).toStrictEqual([0.125, 1].map((value) => ({ format: "0.0%", value })));
	expect(inFile((value) => value.toFixed(0), 0.4, 12.6)).toStrictEqual([0.4, 12.6].map((value) => ({ format: "0", value })));
});

it("words that say something else than their number stay words in the whole column", () => {
	expect(inFile((minutes) => `${minutes / 60} h`, 120, 90)).toStrictEqual(["2 h", "1.5 h"]);
	expect(inFile((metres) => `${(metres / 1000).toFixed(1)} km`, 1234, 5)).toStrictEqual(["1.2 km", "0.0 km"]);
});

it("each number keeps the words beside it, a boolean its answer, and a time in another zone its words", () => {
	const stock = [
		{ content: "", text: "3 kg", value: 3 },
		{ content: "", text: "12 pcs", value: 12 },
	];
	expect(fileColumn(stock)).toStrictEqual([
		{ format: '0" kg"', value: 3 },
		{ format: '0" pcs"', value: 12 },
	]);
	expect(fileColumn([{ content: "", text: "", value: true }])).toStrictEqual(["Yes"]);
	const at = new Date(2026, 11, 31, 18, 30);
	expect(
		fileColumn([
			{ content: "", text: "31 Dec, 6:30 PM", value: at },
			{ content: "", text: "1 Jan, 02:30", value: at },
		]),
	).toStrictEqual([at, "1 Jan, 02:30"]);
});

it("a day goes into the file as a day only where the table shows all of it, so a birthday keeps its year to itself", () => {
	const born = new Date(1950, 2, 12);
	function file(value: unknown, text: string) {
		return fileColumn([{ content: "", text, value }])[0];
	}
	expect([file(born, "12/03/1950"), file(born, "12. März 50"), file("1950-03-12", "1950-03-12")]).toStrictEqual([born, born, "1950-03-12"]);
	expect([file(born, "12 March"), file("1950-03-12", "March 1950"), file("1912-03-12", "12 March")]).toStrictEqual([
		"12 March",
		"March 1950",
		"12 March",
	]);
});
