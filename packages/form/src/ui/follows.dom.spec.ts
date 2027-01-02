import { Schema } from "effect";
import { expect } from "vitest";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { Client, ClientId, clients, Id, studioForm } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const Person = Schema.Struct({
	first: Schema.String,
	fullName: Schema.Trim.check(Schema.isNonEmpty()),
	grams: Schema.NullOr(Schema.Finite),
	id: Id,
	kcal: Schema.NullOr(Schema.Finite),
	last: Schema.String,
	tail: Schema.String,
});
const person = shows((server) => {
	const Form = form(server.saves(Person), (each, { rest, save }) => [
		rest({
			fullName: each.fullName({ follows: `${each.first.value ?? ""} ${each.last.value ?? ""}` }),
			kcal: each.kcal({ follows: each.grams.value && each.grams.value * 2 }),
			tail: each.tail({ follows: each.fullName.value?.toLowerCase() }),
		}),
		save(),
	]);
	return (h) => Form(h);
});

forms.it("what follows is read as if somebody had typed it", [person], function* ({ got, presses, types, value }) {
	yield* types("First (optional)", "Ada");
	yield* types("Grams (optional)", "30");
	expect(value({ label: "Kcal (optional)" })).toBe("60");
	yield* presses("Save");
	expect(got()).toMatchObject([{ first: "Ada", fullName: "Ada", grams: 30, kcal: 60, tail: "ada" }]);
});

const client = shows((server) => {
	const Form = form(server.saves(Client), (each, { rest, save }) => [rest({ slug: each.slug({ follows: each.name.value?.toLowerCase() }) }), save()]);
	return (h) => Form(h);
});

forms.it("a field that she emptied stays empty after a reload", [client], function* ({ reloads, types, value }) {
	yield* types("Name", "Ada");
	expect(value({ label: "Slug (optional)" })).toBe("ada");
	yield* types("Slug (optional)", "");
	yield* types("Name", "Ada King");
	expect(value({ label: "Slug (optional)" })).toBe("");
	yield* reloads();
	expect(value({ label: "Name" })).toBe("Ada King");
	expect(value({ label: "Slug (optional)" })).toBe("");
});

forms.it("a value follows again after a reload", [client], function* ({ got, picks, presses, reloads, types, value }) {
	yield* types("Name", "Ada");
	yield* reloads();
	expect(value({ label: "Slug (optional)" })).toBe("ada");
	yield* picks("Person");
	yield* presses("Save");
	expect(got()).toMatchObject([{ name: "Ada", slug: "ada" }]);
});

forms.it("a field that she wrote herself stays hers after a reload", [client], function* ({ reloads, types, value }) {
	yield* types("Name", "Ada");
	yield* types("Slug (optional)", "ad");
	yield* types("Slug (optional)", "ada");
	yield* reloads();
	yield* types("Name", "Ada King");
	expect(value({ label: "Slug (optional)" })).toBe("ada");
});

const Places = Schema.Struct({
	how: Schema.Union([
		Schema.Struct({ kind: Schema.Literal("walk"), note: Schema.String, pace: Schema.String }),
		Schema.Struct({ bike: Schema.String, kind: Schema.Literal("ride") }),
	]),
	id: Id,
	stops: Schema.Array(Schema.Struct({ id: Id, name: Schema.String, short: Schema.String })),
	where: Schema.Struct({ city: Schema.String, code: Schema.String }),
});
const places = shows((server) => {
	const Form = form(server.saves(Places), (each, { rest, save }) => [
		each.where("Where", (at, ui) => [ui.rest({ code: at.code({ follows: at.city.value?.slice(0, 1) }) })]),
		each.how("How", { walk: ["Walk", (walk, ui) => [walk.pace(), ui.rest({ note: walk.note({ follows: walk.pace.value?.toUpperCase() }) })]] }),
		each.stops("Stops", "Stop", (stop, ui) => [ui.rest({ short: stop.short({ follows: stop.name.value?.slice(0, 2) }) })]),
		rest(),
		save(),
	]);
	return (h) => Form(h);
});

forms.it("a value follows in a group, a case and a row", [places], function* ({ got, inRow, picks, presses, types }) {
	yield* inRow("Where").types("City (optional)", "Oslo");
	yield* picks("Walk");
	yield* types("Pace (optional)", "fast");
	yield* presses("Add stop");
	yield* inRow("Stop 1").types("Name (optional)", "Paris");
	yield* presses("Save");
	expect(got()).toMatchObject([
		{ how: { kind: "walk", note: "FAST", pace: "fast" }, stops: [{ name: "Paris", short: "Pa" }], where: { city: "Oslo", code: "O" } },
	]);
});

const things = liveChoices();
const Order = Schema.Struct({ id: Id, kind: Schema.NullOr(Schema.Literals(["ant", "bee"])), thing: Schema.NullOr(Schema.String) });
const order = shows((server) => {
	things.answers("ant", "ant1", "ant2");
	const Form = form(server.saves(Order), (each, { save }) => [
		each.kind("Kind", { null: "Neither" }),
		each.thing(
			"Thing",
			from(each.kind.value && things.of(each.kind.value), (all) => all.map((one) => [one, one])),
		),
		save(),
	]);
	return (h) => Form(h);
});

forms.it(
	"a pick among the choices of another kind is not sent while the new ones are on their way",
	[order],
	function* ({ got, picks, presses, settle }) {
		yield* picks("Ant");
		yield* picks("ant1");
		yield* picks("Bee");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		things.answers("bee", "bee1", "bee2");
		yield* settle();
		yield* picks("bee2");
		yield* presses("Save");
		expect(got()).toMatchObject([{ kind: "bee", thing: "bee2" }]);
	},
);

forms.it("a pick goes with the field that has no query any more", [order], function* ({ got, picks, presses }) {
	yield* picks("Ant");
	yield* picks("ant1");
	yield* picks("Neither");
	yield* presses("Save");
	expect(got()).toMatchObject([{ kind: null, thing: null }]);
});

const Odd = Schema.Struct({
	helper: Schema.NullOr(ClientId),
	helpers: Schema.Array(ClientId),
	id: Id,
	step: Schema.Literals([-1, 0, 1]),
	theirId: Schema.optional(ClientId),
});
const odd = shows((server) => {
	const Form = studioForm(server.saves(Odd));
	return (h) => Form(h);
});

forms.it("a client is picked also where there may be none, and a number keeps its sign", [odd], function* ({ got, group, picks, presses }) {
	expect([group("Helper"), group("Their")]).not.toContain("missing");
	yield* picks("-1");
	yield* presses("Save");
	expect(got()).toMatchObject([{ helper: null, step: -1 }]);
});

const Visit = Schema.Struct({ id: Id, note: Schema.String, who: Schema.NullOr(ClientId) });
const visit = shows((server) => {
	const Form = form(server.saves(Visit), (each, { save }) => [
		each.note("Note"),
		each.who(
			"Who",
			from(clients, (all) => all.map(({ id, name }) => [id, name])),
			{ follows: ClientId.make(each.note.value === "b" ? "bea" : "gone") },
		),
		save(),
	]);
	return (h) => Form(h);
});

forms.it("a choice follows only to what it offers", [visit], function* ({ got, picked, presses, types }) {
	yield* presses("Save");
	yield* types("Note (optional)", "b");
	expect(picked()).toStrictEqual(["Bea"]);
	yield* presses("Save");
	expect(got()).toMatchObject([{ who: null }, { who: "bea" }]);
});
