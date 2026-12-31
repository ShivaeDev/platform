import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { formFor } from "#ui/formFor.ts";

const Entry = Schema.Struct({ title: Schema.String });

// A coach writes for one client and then looks at the next. Turning the page is picking the other one.
const diary = shows((server) => {
	const write = server.saves(Entry);
	const EntryFor = formFor(
		(person) => ({ ...write, subject: person }),
		(row, { save }) => [row.title("Title"), save("Save")],
	);
	return (h, turn) => EntryFor(turn % 2 === 0 ? "cleo" : "dan")(h, { props: { title: "" } });
});

forms.it(
	"what a coach began to write for one client is not in the form of the next, and is there again",
	[diary],
	function* ({ turns, types, value }) {
		yield* types("Title (optional)", "For Cleo");
		yield* turns();
		expect(value({ label: "Title (optional)" })).toBe("");
		yield* turns();
		expect(value({ label: "Title (optional)" })).toBe("For Cleo");
	},
);
