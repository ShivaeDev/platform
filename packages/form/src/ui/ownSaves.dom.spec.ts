import { Schema } from "effect";
import { expect } from "vitest";
import { titled } from "#test/apps/titled.ts";
import { forms, holdsSaves, offline, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const ASKS = "Somebody changed";
forms.it(
	"her save reached the server but not its answer, and the record with her own title asks her nothing, not even after she has typed on",
	[offline, titled("Buy", "Mine")],
	function* ({ presses, text, turns, types }) {
		yield* types("Title", "Mine ");
		yield* presses("Save");
		yield* turns();
		expect(text()).not.toContain(ASKS);

		yield* types("Title", "Mine too");
		expect(text()).not.toContain(ASKS);
	},
);

forms.it(
	"she typed on during a save and looked at another page, and her own title there asks her nothing",
	[holdsSaves, titled("Buy", "Mine")],
	function* ({ answers, goesBack, opensAnotherPage, presses, text, turns, types, value }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* types("Title", "Mine too");
		yield* opensAnotherPage();
		yield* answers();
		yield* turns();
		yield* goesBack();

		expect(value({ label: "Title" })).toBe("Mine too");
		expect(text()).not.toContain(ASKS);
	},
);

forms.it(
	"bob's title comes while alice's save is under way and she types on, so her next save asks first",
	[holdsSaves, titled("Buy", "Bake")],
	function* ({ answers, got, presses, text, turns, types }) {
		yield* types("Title", "Mine");
		yield* presses("Save");
		yield* types("Title", "Mine too");
		yield* turns();
		yield* answers();

		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: 1, title: "Mine" }]);
		expect(text()).toContain("Title, theirs\nBake");
	},
);

const Water = Schema.Struct({ amountMl: Schema.Int, loggedAt: Schema.DateFromString });

forms.it(
	"a new entry follows the time of now that the page suggests and asks her nothing about the one that she typed",
	[
		shows((server) => {
			const Form = form(server.saves(Water), (water, { save }) => [water.amountMl("Amount"), water.loggedAt("When", { zone: "UTC" }), save("Save")]);
			return (h, turn) => Form(h, { amountMl: 250, loggedAt: new Date(Date.UTC(2026, 11, 31, 9, turn)) });
		}),
	],
	function* ({ text, turns, types }) {
		yield* types("When, time", "08:00");
		yield* turns();
		expect(text()).not.toContain(ASKS);
	},
);

const Session = Schema.Struct({ at: Schema.DateFromString, id: Schema.Number, tags: Schema.Array(Schema.Literals(["a", "b", "c"])) });

forms.it(
	"both moved the session to the same time and its tags came back in another order, which asks her nothing",
	[
		shows((server) => {
			const Form = form(server.saves(Session), (session, { save }) => [
				session.at("When", { zone: "UTC" }),
				session.tags("Tags", { a: "A", b: "B", c: "C" }),
				save("Save"),
			]);
			return (h, turn) => Form(h, { at: new Date(`2026-12-31T0${8 + turn}:00:00Z`), id: 1, tags: turn === 0 ? ["a", "b"] : ["b", "a"] });
		}),
	],
	function* ({ picks, text, turns, types }) {
		yield* types("When, time", "09:00");
		yield* picks("C");
		yield* turns();
		expect(text()).not.toContain(ASKS);
	},
);
