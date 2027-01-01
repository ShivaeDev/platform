import { Arbitrary, Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { calendarText } from "#server/calendarText.ts";

const MADE = { host: "app.example", now: new Date("2027-01-01T12:00:00Z") };

// The characters that the format gives a meaning, and some that take several bytes.
const texts = Arbitrary.map(
	Arbitrary.array(Arbitrary.schema(Schema.Literals(["a", "\\", ";", ",", "n", "\n", ":", " ", "ü", "👩‍👧", "BEGIN:VEVENT\n"]))),
	(parts) => parts.join(""),
);

function file(title: string) {
	const when = { end: null, start: MADE.now };
	return calendarText([{ cancelled: false, id: "party-7", title, when }], MADE);
}

// What a calendar does to read a title.
function titleIn(text: string) {
	const title =
		linesOf(text)
			.find((line) => line.startsWith("SUMMARY:"))
			?.slice("SUMMARY:".length) ?? "";
	return title.replaceAll(/\\(?<character>.)/gu, (_, character: string) => (character === "n" ? "\n" : character));
}

const linesWithout = linesOf(file("")).length;

function linesOf(text: string) {
	return text.replaceAll("\r\n ", "").split("\r\n");
}

function keeps(title: string) {
	const text = file(title);
	const isShort = text.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75);
	return isShort && titleIn(text) === title && linesOf(text).length === linesWithout;
}

it("whatever somebody types as a title comes out as typed, adds no line of its own, and no line is over 75 bytes", () => {
	const checked = Effect.runSync(Arbitrary.checkEffect(texts, keeps, { runs: 1000 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
});
