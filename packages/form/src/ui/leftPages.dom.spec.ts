import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, holdsSaves, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Rating = Schema.Struct({ itemId: Schema.String, note: Schema.String, password: Schema.Redacted(Schema.String) });

const rating = shows((server) => {
	const Form = form(server.saves(Rating), (film, { h, save, set }) => [
		film.note("Your note"),
		film.password("Password", { autocomplete: "off" }),
		Button(h, "Scary").on("click", set({ note: "Too scary" })),
		save("Save"),
	]);
	return (h) => Form(h, { itemId: "alien" });
});

forms.it(
	"nothing that she typed or picked is written into the browser's history when she opens another page",
	[rating],
	function* ({ goesBack, history, opensAnotherPage, presses, types }) {
		yield* presses("Scary");
		yield* types("Password", "hunter2");

		yield* opensAnotherPage();
		yield* goesBack();

		expect(history()).not.toMatch(/scary|hunter/iu);
	},
);

forms.it(
	"after Back, a form that she left during its save can save again once that one is through",
	[holdsSaves, rating],
	function* ({ answers, goesBack, got, opensAnotherPage, presses, text, types }) {
		yield* types("Your note (optional)", "Great");
		yield* types("Password", "hunter2");
		yield* presses("Save");
		yield* opensAnotherPage();
		expect(text()).toContain("Another page");
		yield* answers();

		yield* goesBack();
		yield* types("Your note (optional)", "Even better");
		yield* types("Password", "hunter2");
		yield* presses("Save");

		expect(got()).toMatchObject([{ note: "Great" }, { note: "Even better" }]);
	},
);
