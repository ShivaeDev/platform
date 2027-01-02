import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Weekday = Schema.Literals(["mon", "tue"]);
const Hours = Schema.Struct({ closes: Schema.Int, opens: Schema.Int });
const Thing = Schema.String.pipe(Schema.brand("Thing"));
const DAYS = { mon: "Monday", tue: "Tuesday" };
const PEOPLE = [
	["a", "Ada"],
	["b", "Bo"],
] as const;
const THINGS = [
	[Thing.make("chair"), "Chair"],
	[Thing.make("desk"), "Desk"],
] as const;
const MORNING = { closes: 2, opens: 1 };

// One table for each kind of value that a table may hold, and one of them in each row of a list.
const Club = Schema.Struct({
	id: Schema.String,
	mails: Schema.Record(Schema.String, Schema.Boolean),
	rights: Schema.Record(Schema.String, Schema.Literals(["none", "read"])),
	rooms: Schema.Array(Schema.Struct({ keys: Schema.Record(Schema.String, Schema.Int), signs: Schema.Record(Weekday, Schema.String) })),
	stock: Schema.Record(Schema.String, Schema.Record(Thing, Schema.Int)),
	visits: Schema.Record(Weekday, Schema.Array(Hours)),
	words: Schema.Record(Schema.Literals(["de", "en"]), Schema.String),
});
export const club = {
	id: "club",
	mails: { a: true, gone: true },
	rights: { b: "read" },
	rooms: [{ keys: {}, signs: { mon: "Open", tue: "Shut" } }],
	stock: { a: { chair: 1 } },
	visits: { mon: [MORNING], tue: [] },
	words: { de: "Hallo", en: "Hi" },
} satisfies typeof Club.Encoded;

export const clubPage = shows((server) => {
	const Form = form(server.saves(Club), (fields, { save }) => [
		fields.mails.each("Mails", PEOPLE, { hint: "Once a day" }),
		fields.rights.each("Rights", PEOPLE, { none: "Nothing", read: "Reads" }),
		fields.rooms("Rooms", "Room", (room) => [room.signs.each("Signs", DAYS), room.keys.each("Keys", [["b", "Bo"]])]),
		fields.stock.each("Stock", PEOPLE, "Thing", (thing) => [thing.key("What", THINGS), thing.value("Pieces")]),
		fields.visits.each("Visits", DAYS, "Visit", (visit) => [visit.opens("From"), visit.closes("To")]),
		fields.words.each("Words", { de: "German", en: "English" }),
		save("Save"),
	]);
	return (h) => Form(h, { ...club, stock: { a: { [THINGS[0][0]]: 1 } } });
});

const Weekend = Schema.Struct({
	hours: Schema.Record(Weekday, Schema.optionalKey(Hours)).check(
		Schema.makeFilter((hours) => Object.keys(hours).length > 0 || "Open on one day at least"),
	),
	id: Schema.String,
});
export const weekendPage = shows((server) => {
	const Form = form(server.saves(Weekend), (shop, { save }) => [
		shop.hours.each("Hours", DAYS, (day) => [day.opens("Opens"), day.closes("Closes")]),
		save("Save"),
	]);
	return (h) => Form(h, { hours: { mon: MORNING }, id: "shop" });
});

const Clues = Schema.Struct({ may: Schema.Record(Schema.String, Schema.Literals(["hint", "solution"])) });
export const cluesPage = shows((server) => {
	const Form = form(server.saves(Clues), (clues, { save }) => [
		clues.may.each("May see", PEOPLE, { hint: "A hint", solution: "The solution" }),
		save("Save"),
	]);
	return (h) => Form(h);
});
