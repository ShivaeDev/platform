import { Schema } from "effect";
import { expect } from "vitest";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { ClientId, Id } from "#test/apps/studio.ts";
import { offline, visitOf } from "#test/apps/workoutEntry.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const late = visitOf();
forms.it(
	"a pick that has to be made is never sent empty while its choices load, and the field that waits has the focus",
	[late.page],
	function* ({ focused, got, picks, presses, said, settle }) {
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(focused()).toBe("Client: The choices are not there yet");
		late.live.answers("clients", "Ada");
		yield* settle();
		expect(said()).toBe("Client: Pick one.");
		yield* picks("Ada");
		yield* presses("Save");
		expect(got()).toMatchObject([{ client: "Ada" }]);
	},
);

const unread = visitOf();
forms.it(
	"nor while they cannot be read, and the way to try again has the field's name around it",
	[unread.page],
	function* ({ focused, got, group, presses, settle }) {
		unread.live.fails("clients", offline);
		yield* settle();
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(focused()).toBe("Try again");
		expect(group("Client")).toContain("The choices are not there yet");
	},
);

const Depends = Schema.Struct({ client: ClientId, id: Id, kind: Schema.NullOr(Schema.Literals(["known", "new"])) });
const depends = liveChoices();
const question = shows((server) => {
	const Form = form(server.saves(Depends), (it, { save }) => [
		it.kind("Kind"),
		it.client(
			"Client",
			from(it.kind.value && depends.of(it.kind.value), (all) => all.map((name) => [ClientId.make(name), name])),
		),
		save(),
	]);
	return (h) => Form(h);
});
forms.it(
	"a pick that has to be made and that nothing asks for yet stops the save and says which one",
	[question],
	function* ({ got, presses, said, text }) {
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(said()).toBe("Client: Can't be picked yet.");
		expect(text()).toContain("Client: Can't be picked yet");
	},
);

const Booking = Schema.Struct({
	day: Schema.Literals(["monday", "friday"]),
	id: Id,
	minutes: Schema.String,
	name: Schema.String,
	slug: Schema.String,
});
const booking = shows((server) => {
	const Form = form(server.saves(Booking), (it, { save }) => [
		it.name("Name"),
		it.day("Day"),
		it.minutes("How long", { follows: it.day.value === "friday" ? "30" : "60" }),
		it.slug("Slug", { follows: (it.name.value ?? "").toLowerCase() }),
		save(),
	]);
	return (h) => Form(h);
});
forms.it("a value that changes because it follows another is told, until somebody wrote there", [booking], function* ({ picks, said, types }) {
	yield* picks("Friday");
	expect(said()).toBe("How long: 30");
	yield* types("Name (optional)", "Ada");
	expect(said()).toBe("Slug: ada");
	yield* types("How long (optional)", "45");
	yield* picks("Monday");
	expect(said()).not.toContain("How long");
});

const first = visitOf();
forms.it(
	"somebody who has nothing to pick from yet hears that, also when a save is refused for it",
	[first.page],
	function* ({ focused, got, presses, settle, text }) {
		first.live.answers("clients");
		yield* settle();
		expect(text()).toContain("Nothing to pick");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(focused()).toBe("Client: Pick one");
	},
);
