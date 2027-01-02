import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { writeWorkbook } from "@shivaedev/table/writeWorkbook.ts";
import { type Country, csvOf } from "#test/imports/csvOf.ts";
import { DrawnMembers, HEADINGS, importColumns, isSame, Members, membersOf, tableOf } from "#test/imports/members.ts";
import { type Cells, sheetStory } from "#test/imports/sheetStory.ts";
import { shuffled } from "#test/imports/shuffled.ts";
import { readNumber } from "#ui/sheet/written/readNumber.ts";
import { writingOf } from "#ui/sheet/written/writingOf.ts";

const Keys = Schema.Array(Schema.Int);

sheetStory.it("what a table saves comes back in as the same rows", [], function* ({ breaks, reads }) {
	expect(
		yield* breaks(DrawnMembers, (drawn) => {
			const members = membersOf(drawn);
			return Effect.map(
				Effect.flatMap(writeWorkbook(tableOf(members)), (file) => reads(Members, importColumns, file)),
				({ rows, says }) => says.length === 0 && isSame(rows, members),
			);
		}),
	).toBeUndefined();
});

for (const country of ["german", "american"] satisfies readonly Country[]) {
	sheetStory.it(`a ${country} CSV holds the same rows, or asks, and never holds others`, [], function* ({ breaks, reads }) {
		expect(
			yield* breaks(DrawnMembers, (drawn) => {
				const members = membersOf(drawn);
				return Effect.map(reads(Members, importColumns, csvOf(country, members)), ({ rows, says }) =>
					says.length === 0 ? isSame(rows, members) : says.every((fault) => / (?:Fee|Since|Seen): Nobody can tell/u.test(fault)),
				);
			}),
		).toBeUndefined();
	});
}

sheetStory.it("the order of columns and lines, strange columns and empty lines change no row", [], function* ({ breaks, opens, reads }) {
	const Moved = Schema.Struct({ columns: Keys, drawn: DrawnMembers, gaps: Keys, lines: Keys });
	expect(
		yield* breaks(Moved, ({ columns, drawn, gaps, lines }) => {
			function wide(line: Cells[number], strange: string) {
				return shuffled([...HEADINGS.map((_, place) => line[place] ?? ""), strange, ""], columns);
			}
			return Effect.gen(function* () {
				const sheets = yield* opens(yield* writeWorkbook(tableOf(membersOf(drawn))));
				const cells = typeof sheets === "string" ? [] : (sheets[0]?.lines ?? []).slice(1).map((line) => line.cells);
				const moved = shuffled(cells, lines).flatMap((line, at) => [...((gaps[at] ?? 0) % 2 === 0 ? [] : [[], [" ", false, ""]]), wide(line, "x")]);
				const found = yield* reads(Members, importColumns, [["Our club"], wide(HEADINGS, "Shoe size"), ...moved]);
				return found.says.length === 0 && isSame(found.rows, shuffled(membersOf(drawn), lines));
			});
		}),
	).toBeUndefined();
});

for (const locale of ["de-DE", "en-US", "de-CH", "fr-FR"]) {
	sheetStory.it(`an amount as ${locale} writes it is that amount or a question, and never another`, [], function* ({ breaks }) {
		const Written = Schema.Struct({
			amounts: Schema.Array(Schema.Int.check(Schema.isBetween({ maximum: 9_999_999_999, minimum: -9_999_999_999 }))),
			digits: Schema.Literals([0, 2, 3]),
			grouped: Schema.Boolean,
		});
		expect(
			yield* breaks(Written, ({ amounts, digits, grouped }) => {
				const numbers = amounts.map((amount) => Number((amount / 1000).toFixed(digits)));
				const style = { maximumFractionDigits: 3, minimumFractionDigits: digits, useGrouping: grouped };
				const texts = numbers.map((each) => each.toLocaleString(locale, style));
				const writing = writingOf(texts, []);
				return Effect.succeed(
					texts.every((text, at) => {
						const read = readNumber(text, writing);
						return "wrong" in read || Number(read.text) === numbers[at];
					}),
				);
			}),
		).toBeUndefined();
	});
}

sheetStory.it("whatever the cells hold, each line becomes a row that the command takes, or says what is wrong", [], function* ({ breaks, reads }) {
	const AnyCells = Schema.Array(Schema.Array(Schema.Union([Schema.String, Schema.Number, Schema.Boolean])));
	expect(
		yield* breaks(AnyCells, (cells) =>
			Effect.map(
				reads(Members, importColumns, [HEADINGS, ...cells]),
				({ rows, says }) => Schema.is(Members)(rows) && says.every((fault) => /^\d+ [^:]+: ./u.test(fault)),
			),
		),
	).toBeUndefined();
});

sheetStory.it("whatever the bytes, a file opens or is refused", [], function* ({ breaks, opens }) {
	const Bytes = Schema.Array(Schema.Int.check(Schema.isBetween({ maximum: 255, minimum: 0 })));
	expect(yield* breaks(Bytes, (bytes) => Effect.as(opens(new Uint8Array(bytes)), true))).toBeUndefined();
});
