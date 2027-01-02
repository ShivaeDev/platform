import { Effect, Redacted, Schema } from "effect";
import { expect } from "vitest";
import { shopHours } from "#test/apps/shopHours.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Guests = Schema.Struct({
	guests: Schema.Array(Schema.Struct({ eats: Schema.Boolean, wish: Schema.optionalKey(Schema.String) })),
	id: Schema.String,
});

forms.it(
	"what she wrote into a field of a row that has left the screen since is not sent",
	[
		shows((server) => {
			const Form = form(server.saves(Guests), ({ guests }, { save }) => [
				guests("Guests", "Guest", ({ eats, wish }) => [eats("Eats with us"), eats.value && wish("Wish")]),
				save("Save"),
			]);
			return (h) => Form(h, { guests: [{ eats: true }], id: "1" });
		}),
	],
	function* ({ got, inRow, presses }) {
		yield* inRow("Guest 1").types("Wish (optional)", "No nuts");
		yield* inRow("Guest 1").picks("Eats with us");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ guests: [{ eats: false }], id: "1" }]);
	},
);

const Visit = Schema.Struct({
	id: Schema.String,
	visits: Schema.NonEmptyArray(
		Schema.Struct({ at: Schema.Date.pipe(Schema.withConstructorDefault(Effect.succeed(new Date(0)))), place: Schema.NullOr(Schema.String) }),
	),
});
forms.it(
	"a new row is the same after a reload, and the names that the page joined to the rows change nothing",
	[
		shows((server) => {
			const Form = form(server.saves(Visit), (visit, { save }) => [
				visit.visits("Visits", "Visit", (each) => [each.at("When", { zone: "UTC" }), each.place("Place")]),
				save("Save"),
			]);
			const visits = [{ at: new Date(1), country: "NL", place: "Delft" }] as const;
			return (h) => Form(h, { id: "1", visits });
		}),
	],
	function* ({ got, inRow, presses, reloads }) {
		yield* presses("Save");
		yield* presses("Add visit");
		yield* inRow("Visit 2").types("Place (optional)", "Gouda");
		yield* reloads();
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{ id: "1", visits: [{ at: new Date(1), place: "Delft" }] },
			{
				id: "1",
				visits: [
					{ at: new Date(1), place: "Delft" },
					{ at: new Date(0), place: "Gouda" },
				],
			},
		]);
	},
);

forms.it(
	"what is wrong with a whole row is said by the name of the row, and she stands in its first field",
	[shopHours()],
	function* ({ focused, inRow, presses, said }) {
		yield* inRow("Opening 2").types("Closes at", "9");
		yield* presses("Save");
		expect(said()).toBe("Opening 2: Closes before it opens.");
		yield* inRow("Opening 2").types("Opens at", "7");
		yield* inRow("Opening 2").types("Closes at", "3");
		yield* presses("Save");
		expect(focused()).toBe("Opens at");
	},
);

forms.it("who removes a row in a form that saves by itself keeps a place in it", [shopHours({ itself: true })], function* ({ focused, presses }) {
	yield* presses("Remove opening 1");
	expect(focused()).toBe("Put back opening 1");
});

const Site = Schema.Struct({
	hooks: Schema.Array(
		Schema.Struct({ headers: Schema.Record(Schema.String, Schema.Redacted(Schema.String)), url: Schema.String.check(Schema.isNonEmpty()) }),
	),
	id: Schema.String,
});
forms.it(
	"what she writes in one row puts no secret of the other rows on the device",
	[
		shows((server) => {
			const Form = form(server.saves(Site), (site, { save }) => [
				site.hooks("Webhooks", "Webhook", (hook) => [hook.url("Address"), hook.headers.draw("Headers", ({ h }) => h.p("Set"))]),
				save("Save"),
			]);
			const hooks = [
				{ headers: { authorization: Redacted.make("hunter2") }, url: "one" },
				{ headers: {}, url: "two" },
			];
			return (h) => Form(h, { hooks, id: "1" });
		}),
	],
	function* ({ inRow, storedDrafts }) {
		yield* inRow("Webhook 2").types("Address", "three");
		expect(yield* storedDrafts()).toBeUndefined();
	},
);
