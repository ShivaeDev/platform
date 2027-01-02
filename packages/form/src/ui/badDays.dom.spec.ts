import { Effect, Schema } from "effect";
import { Html } from "effect/ui/html";
import { expect } from "vitest";
import { coachAccess, Grant } from "#test/apps/access.ts";
import { forms, holdsSaves, offline, onPhone, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Title = Schema.Trim.check(Schema.isNonEmpty());
const NewNote = Schema.Struct({ id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))), title: Title });

const newNote = shows((server) => {
	const Form = form(server.saves(NewNote), (note, { save }) => [note.title("Title"), save("Add")]);
	return (h) => Form(h, {});
});

forms.it(
	"a double click on a new note adds it once and doesn't call the empty form a mistake",
	[newNote],
	function* ({ got, invalid, presses, types }) {
		yield* types("Title", "Milk");
		yield* presses("Add");
		yield* presses("Add");

		expect(got()).toMatchObject([{ title: "Milk" }]);
		expect(invalid()).toStrictEqual([]);

		yield* presses("Add");
		expect(invalid()).toStrictEqual(["Title"]);
	},
);

forms.it("starting over leaves somebody at the keyboard in the form", [newNote], function* ({ focused, presses, reloads, types }) {
	yield* types("Title", "Milk");
	yield* reloads();

	yield* presses("Start over");

	expect(focused()).toBe("Title");
});

// Each tab draws the form by itself, and both share the device.
const twoTabs = shows((server) => {
	const Form = form(server.saves(NewNote), (note, { save }) => [note.title("Title"), save("Add")]);
	const Tab = Html.component({ message: Schema.Never, model: Schema.Null, name: "Tab" }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => h.section(Form(h, {})),
	});
	return (h, turn) =>
		h.div(
			["first", "second"].slice(0, turn + 1).map((tab) =>
				h.section
					.key(tab)
					.attr("aria-label", tab)
					.children(Tab(h, { key: tab })),
			),
		);
});

forms.it(
	"a new note that she begins in a second tab is another one than that in the first, so both are added",
	[twoTabs],
	function* ({ got, settle, turns, types, within }) {
		yield* types("Title", "Milk");
		yield* turns();
		const first = within({ name: "first", role: "region" });
		const second = within({ name: "second", role: "region" });
		yield* second.enter({ label: "Title" }, "Eggs");
		yield* second.click({ name: "Add", role: "button" });
		yield* settle();
		yield* first.click({ name: "Add", role: "button" });
		yield* settle();

		expect(got()).toMatchObject([{ title: "Eggs" }, { title: "Milk" }]);
		const [eggs, milk] = got().map((note) => Schema.decodeUnknownSync(NewNote)(note).id);
		expect(eggs).not.toBe(milk);
	},
);

const off = { body: "off", food: "off", training: "off", water: "off" } as const;
// Moving on leaves the page.
const access = shows((server) => {
	const Form = coachAccess(server.saves(Grant));
	return (h, turn) => h.div(turn === 0 && Form(h, { coachId: "c", grants: off }));
});

forms.it(
	"an access that she takes back during the save and then leaves does not stay given",
	[holdsSaves, access],
	function* ({ answers, got, settle, turns, within }) {
		const food = within({ name: "Food", role: "radiogroup" });
		yield* food.click({ label: "Manage" });
		yield* settle();
		yield* food.click({ label: "Off" });
		yield* settle();
		yield* turns();

		yield* answers();
		yield* answers();

		expect(got()).toStrictEqual([
			{ coachId: "c", grants: { ...off, food: "manage" } },
			{ coachId: "c", grants: off },
		]);
	},
);

forms.it(
	"an access that failed to be given is not given because she looks at the page again and leaves",
	[offline, access],
	function* ({ comesBack, got, picked, reloads, settle, turns, within }) {
		yield* within({ name: "Food", role: "radiogroup" }).click({ label: "Manage" });
		yield* settle();
		yield* reloads();
		yield* comesBack();
		expect(picked()).toContain("Manage");
		const before = got().length;

		yield* turns();

		expect(got().slice(before)).toStrictEqual([]);
	},
);

const Workout = Schema.Struct({ id: Schema.Number, note: Schema.String, version: Schema.Int });
const workout = shows((server) => {
	const Form = form(
		server.command(Workout, (row) => ({ ...row, version: row.version + 1 })),
		(row, { autosave }) => [row.note("Note"), autosave()],
	);
	return (h, turn) => h.div(turn === 0 && Form(h, { id: 1, note: "", version: 1 }));
});

forms.it(
	"a note that saves by itself is saved when the back gesture takes her away in the middle of it, and goes off the device",
	[workout],
	function* ({ got, storedDrafts, turns, writes }) {
		yield* writes("Note (optional)", "Knee hurts");

		yield* turns();

		expect(got()).toStrictEqual([{ id: 1, note: "Knee hurts", version: 1 }]);
		expect(yield* storedDrafts()).toBeUndefined();
	},
);

forms.it(
	"what she adds to a note during its save goes out on the version of that save, also when she has left",
	[holdsSaves, workout],
	function* ({ answers, got, turns, types, writes }) {
		yield* types("Note (optional)", "Knee");
		yield* writes("Note (optional)", "Knee hurts");
		yield* turns();
		yield* answers();
		yield* answers();

		expect(got()).toStrictEqual([
			{ id: 1, note: "Knee", version: 1 },
			{ id: 1, note: "Knee hurts", version: 2 },
		]);
	},
);

forms.it(
	"a note that could not be sent after she left is told in the corner and waits on the device",
	[offline, workout],
	function* ({ notice, storedDrafts, turns, writes }) {
		yield* writes("Note (optional)", "Knee hurts");

		yield* turns();

		expect(notice()).toContain("Something went wrong. Try again.");
		expect(yield* storedDrafts()).toContain("Knee hurts");
	},
);

const Day = Schema.String.annotate({ format: "date" });
const Answer = Schema.Struct({ questionId: Schema.String, value: Schema.NullOr(Schema.Literals([1, 2])), week: Day });

forms.it(
	"an answer that could not be sent does not become the answer of the next week",
	[
		offline,
		shows((server) => {
			const Form = form(server.saves(Answer), (answer, { autosave }) => [
				answer.value("How did you sleep?", { 1: "Badly", 2: "Well", null: "Not said" }),
				autosave(),
			]);
			return (h, turn) => Form(h, { questionId: "sleep", value: null, week: turn === 0 ? "2026-12-20" : "2026-12-27" });
		}),
	],
	function* ({ picked, picks, turns }) {
		yield* picks("Well");

		yield* turns();

		expect(picked()).toStrictEqual(["Not said"]);
	},
);

const Item = Schema.Struct({ itemId: Schema.String, photoId: Schema.NullOr(Schema.String), title: Schema.String });

forms.it(
	"what she types into an item stays when her partner gives it a photo, also where the command always asks for one",
	[
		shows((server) => {
			const Form = form(server.saves(Item), (item, { save }) => [item.title("Title"), save("Save")]);
			return (h, turn) => Form(h, { itemId: "1", photoId: turn === 0 ? null : "theirs", title: "One" });
		}),
	],
	function* ({ turns, types, value }) {
		yield* types("Title (optional)", "Two");

		yield* turns();

		expect(value({ label: "Title (optional)" })).toBe("Two");
	},
);

const Message = Schema.Struct({ ...NewNote.fields, title: Title.check(Schema.isMaxLength(2000)) });
const messageBox = shows((server) => {
	const Form = form(server.saves(Message), (message, { save }) => [message.title("Message", { enter: "saves" }), save("Send")]);
	return (h) => Form(h, {});
});

forms.it(
	"a second message that she sends while the first is on its way goes out after it",
	[holdsSaves, messageBox],
	function* ({ answers, got, pressKey, settle, types, value }) {
		yield* types("Message", "Hi");
		yield* pressKey({ label: "Message" }, "Enter");
		yield* settle();
		yield* types("Message", "How are you?");
		yield* pressKey({ label: "Message" }, "Enter");
		yield* settle();

		yield* answers();
		yield* answers();

		expect(got()).toMatchObject([{ title: "Hi" }, { title: "How are you?" }]);
		expect(value({ label: "Message" })).toBe("");
	},
);

forms.it(
	"on a phone the return key begins a line in a message instead of sending half of it",
	[onPhone, messageBox],
	function* ({ got, pressKey, settle, types }) {
		yield* types("Message", "Dear Ada,");

		yield* pressKey({ label: "Message" }, "Enter");
		yield* settle();

		expect(got()).toStrictEqual([]);
	},
);
