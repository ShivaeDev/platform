import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Task = Schema.Struct({
	done: Schema.Boolean,
	id: Schema.String,
	kind: Schema.Literals(["a", "b"]),
	note: Schema.NonEmptyString,
	place: Schema.NonEmptyString,
	repeats: Schema.optionalKey(Schema.Struct({ days: Schema.Int })),
	size: Schema.Literals(["s1", "s2", "s3", "s4", "s5", "s6", "s7"]),
	who: Schema.String,
});
const SIZES = { s1: "One", s2: "Two", s3: "Three", s4: "Four", s5: "Five", s6: "Six", s7: "Seven" };
const PEOPLE = Array.from({ length: 20 }, (_, at) => [`p${at}`, `Person ${at}`] as const);
const task = { done: false, id: "1", kind: "a", note: "As it was", place: "Here", size: "s1", who: "p1" } as const;

// Nobody may change it at first, and the page lets them once it moves on.
const lockedAtFirst = shows((server) => {
	const Form = form(server.saves(Task), (fields, { h, save, set }) => [
		fields.done("Done"),
		fields.kind("Kind", { a: "First", b: "Second" }),
		fields.size("Size", SIZES),
		fields.who("Who", PEOPLE),
		fields.repeats("Repeats", (every) => every.days("Every")),
		fields.note("Note"),
		fields.place.draw("Place", (own) => own.h.button.attr("type", "button").on("click", own.set("There")).children("Move there")),
		h.button
			.attr("type", "button")
			.on("click", set({ note: "As last time" }))
			.children("As last time"),
		save("Save"),
	]);
	return (h, turn) => Form(h, { ...task, readOnly: turn === 0 });
});

forms.it("nothing in a form that only shows can be changed, also by a control of the app's own", [lockedAtFirst], function* ({ inReach, settle }) {
	yield* settle();
	expect(inReach()).toStrictEqual(["As last time"]);
});

forms.it("what a button of the page fills in meanwhile does not come out later", [lockedAtFirst], function* ({ got, presses, turns, value }) {
	yield* presses("As last time");
	yield* turns();
	expect(value({ label: "Note" })).toBe("As it was");
	yield* presses("As last time");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...task, note: "As last time" }]);
});

const Room = Schema.Struct({
	beds: Schema.Literals(["one", "two"]),
	has: Schema.Array(Schema.Literals(["bath", "view"])),
	id: Schema.String,
	name: Schema.String,
	pets: Schema.Boolean,
});
const room: typeof Room.Type = { beds: "one", has: ["bath", "view"], id: "r", name: "Blue", pets: true };

// The owner looks at a room first, and then may change it in the same place.
const roomPage = shows((server) => {
	const Form = form(server.saves(Room), (fields, { h, readOnly, save, set }) => [
		fields.name("Name"),
		fields.beds("Beds", { one: "One bed", two: "Two beds" }),
		fields.has("Has", { bath: "A bath", view: "A view" }),
		fields.pets("Pets may come"),
		readOnly ? null : Button(h, "No pets").on("click", set({ pets: false })),
		save("Save"),
	]);
	return (h, turn) => Form(h, { ...room, readOnly: turn === 0 });
});

forms.it("a form that only shows says each answer as a text, and offers no other", [roomPage], function* ({ picked, text, settle, value }) {
	yield* settle();
	expect([value({ label: "Beds" }), value({ label: "Has" }), picked()]).toStrictEqual(["One bed", "A bath, A view", ["Pets may come"]]);
	expect(text()).not.toMatch(/Two beds|No pets|Save/u);
});

forms.it("once she may change it, nothing is there that she did not do", [roomPage], function* ({ got, picks, presses, turns }) {
	yield* turns();
	yield* picks("Two beds");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...room, beds: "two" }]);
});
