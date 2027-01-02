import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, refuses, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Text = Schema.String.check(Schema.isNonEmpty({ message: "Write something" }));
const Place = Schema.Struct({ city: Text, zip: Text });
const Trip = Schema.Struct({
	id: Schema.String,
	legs: Schema.NullOr(Schema.Struct({ stops: Schema.Array(Schema.Struct({ at: Schema.NullOr(Place), name: Text })) })),
});
const trip = shows((server) => {
	const Form = form(server.saves(Trip), ({ legs }, { h, save }) => [
		legs("With stops", ({ stops }) => [
			stops("Stops", "Stop", (stop) => [stop.name("Name"), stop.at("Has an address", ({ city, zip }) => [city("City"), zip("Zip")])]),
			Button(h, "Copy them").on("click", stops.add(stops.value)),
		]),
		save("Save"),
	]);
	return (h, turn) => Form(h, { id: "1", legs: { stops: ["Oslo", turn === 0 ? "Bergen" : "Narvik"].map((name) => ({ at: null, name })) } });
});

forms.it(
	"what the server refused in a row stays with that row when the one above goes, until she repairs it",
	[trip, refuses("legs.stops.1.name", "No train goes there")],
	function* ({ inRow, presses, said, text }) {
		yield* inRow("Stop 2").types("Name", "Atlantis");
		yield* presses("Save");
		expect(said()).toBe("With stops, Stop 2, Name: No train goes there.");
		yield* presses("Remove stop 1");
		expect(text()).toContain("No train goes there");
		yield* inRow("Stop 1").types("Name", "Bergen");
		expect(text()).not.toContain("No train goes there");
	},
);

forms.it(
	"she is asked before the list of somebody else takes the place of hers, also inside a group",
	[trip],
	function* ({ inRow, presses, text, turns }) {
		yield* inRow("Stop 1").types("Name", "Voss");
		yield* turns();
		yield* presses("Take theirs");
		expect(text()).toContain("What you wrote is then gone.");
	},
);

forms.it("a copied row has what was right in a group that is half written", [trip], function* ({ inRow, picks, presses }) {
	yield* presses("Remove stop 2");
	yield* picks("Has an address");
	yield* inRow("Stop 1").types("City", "Oslo");
	yield* presses("Copy them");
	expect(inRow("Stop 2").value("City")).toBe("Oslo");
});
