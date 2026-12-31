import { Schema } from "effect";
import { expect } from "vitest";
import { SendTimes, sendTimes } from "#test/apps/sessions.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Shirt = Schema.Struct({
	fit: Schema.optional(Schema.Literals(["slim", "wide"])),
	gift: Schema.optional(Schema.Literal("yes")),
	level: Schema.Literals(["l", "h"]).transform(["low", "high"]),
	size: Schema.Enum({ Large: "large", Small: "small" }),
	stars: Schema.Literals([1, 2, 3]),
	years: Schema.Array(Schema.Literals(["2026", "2025"])),
});

forms.it(
	"whatever the schema calls a choice, she picks by its words, and several picks go out in the schema's order",
	[
		shows((server) => {
			const Form = form(server.saves(Shirt), (shirt, { save }) => [
				shirt.fit("Fit", { null: "Either", slim: "Slim", wide: "Wide" }),
				shirt.gift("Gift", { null: "No", yes: "Yes" }),
				shirt.level("Level", { high: "High", low: "Low" }),
				shirt.size("Size", { large: "Large", small: "Small" }),
				shirt.stars("Stars", { 1: "One", 2: "Two", 3: "Three" }),
				shirt.years("Years", { 2025: "Last year", 2026: "This year" }),
				save("Save"),
			]);
			return (h) => Form(h, {});
		}),
	],
	function* ({ got, picks, presses }) {
		for (const word of ["Yes", "High", "Large", "Two", "Last year", "This year"]) {
			yield* picks(word);
		}

		yield* presses("Save");

		expect(got()).toStrictEqual([{ gift: "yes", level: "high", size: "large", stars: 2, years: ["2026", "2025"] }]);
	},
);

const Session = Schema.Struct({ clientId: Schema.String, minutes: Schema.Int });

forms.it(
	"a session is not booked before she has picked a client, and of two clients with one name she gets the one she picked",
	[
		shows((server) => {
			const Form = form(server.saves(Session), (session, { save }) => [
				session.clientId("Client", [
					["a1", "Ada"],
					["a2", "Ada"],
				]),
				save("Book"),
			]);
			return (h) => Form(h, { props: { minutes: 60 } });
		}),
	],
	function* ({ click, got, presses, said, settle }) {
		yield* presses("Book");
		expect(said()).toBe("Not saved. Client: Pick one.");

		yield* click("label:last-of-type > input");
		yield* settle();
		yield* presses("Book");

		expect(got()).toStrictEqual([{ clientId: "a2", minutes: 60 }]);
	},
);

forms.it(
	"times go to everyone she picked, without the time that somebody else took meanwhile",
	[
		shows((server) => {
			const Form = sendTimes(server.saves(SendTimes));
			const nine = [new Date(1), "Mon 9:00"] as const;
			const ten = [new Date(2), "Mon 10:00"] as const;
			const clients = [
				["ada", "Ada"],
				["bea", "Bea"],
			] as const;
			return (h, turn) => Form(h, { props: { clients, free: turn === 0 ? [nine, ten] : [ten] } });
		}),
	],
	function* ({ got, picks, presses, turns }) {
		for (const word of ["Ada", "Bea", "Ada", "Mon 9:00", "Mon 10:00"]) {
			yield* picks(word);
		}

		yield* turns();
		yield* presses("Send 1 times to 1 clients");

		expect(got()).toStrictEqual([{ clientIds: ["bea"], note: "", times: [new Date(2)] }]);
	},
);

const Day = Schema.Struct({ country: Schema.String, exerciseSlugs: Schema.Array(Schema.String), id: Schema.Number });
const COUNTRIES = Array.from({ length: 9 }, (_, at) => [`c${at}`, `Country ${at}`] as const);

forms.it(
	"what a record holds but the page no longer offers stays until she picks something else",
	[
		shows((server) => {
			const Form = form(server.saves(Day), (day, { save }) => [
				day.exerciseSlugs("Exercises", [
					["row", "Row"],
					["squat", "Squat"],
				]),
				day.country("Country", COUNTRIES),
				save("Save"),
			]);
			return (h) => Form(h, { props: { country: "gone", exerciseSlugs: ["archived", "row"], id: 1 } });
		}),
	],
	function* ({ got, picks, presses, select }) {
		yield* picks("Squat");
		yield* presses("Save");
		yield* select({ label: "Country" }, "Country 3");
		yield* presses("Save");

		const exerciseSlugs = ["archived", "row", "squat"];
		expect(got()).toStrictEqual([
			{ country: "gone", exerciseSlugs, id: 1 },
			{ country: "c3", exerciseSlugs, id: 1 },
		]);
	},
);

const Rating = Schema.Struct({ id: Schema.Int, note: Schema.String, stars: Schema.Literals([1, 2, 3]) });

forms.it(
	"a book that nobody has rated starts without a pick, asks her for one and saves it",
	[
		shows((server) => {
			const Form = form(server.saves(Rating), (rating, { save }) => [
				rating.stars("Stars", { 1: "One", 2: "Two", 3: "Three" }),
				rating.note("Note"),
				save("Save"),
			]);
			return (h) => Form(h, { props: { id: 7, note: null, stars: null } });
		}),
	],
	function* ({ got, picks, presses, said, types }) {
		yield* types("Note (optional)", "Slow start");
		yield* presses("Save");
		expect(said()).toBe("Not saved. Stars: Pick one.");

		yield* picks("Two");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ id: 7, note: "Slow start", stars: 2 }]);
	},
);
