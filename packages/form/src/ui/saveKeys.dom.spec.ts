import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Name = Schema.Struct({ name: Schema.NonEmptyString });
const Town = Schema.Struct({ town: Schema.NonEmptyString });

const twoForms = shows((server) => {
	const Names = form(server.saves(Name), (fields, { save }) => [fields.name("Name"), save("Save name")]);
	const Towns = form(server.saves(Town), (fields, { save }) => [fields.town("Town"), save("Save town")]);
	return (h) =>
		h.div(
			Names(h, { key: "names" }),
			Dialog(h, "Where", { button: Button(h, "Ask") }, () => Towns(h, { key: "towns" })),
		);
});

forms.it("Ctrl+S in a dialog saves what stands in it and nothing behind it", [twoForms], function* ({ got, presses, pressesSaveKeys, types }) {
	yield* types("Name", "Ada");
	yield* presses("Ask");
	yield* pressesSaveKeys();
	expect(got()).toStrictEqual([]);
	yield* types("Town", "London");
	yield* pressesSaveKeys();
	expect(got()).toStrictEqual([{ town: "London" }]);
});

forms.it("the same key saves on a Greek and on a Russian keyboard", [twoForms], function* ({ got, pressesSaveKeys, types }) {
	yield* types("Name", "Άδα");
	yield* pressesSaveKeys("σ");
	yield* types("Name", "Ада");
	yield* pressesSaveKeys("ы");
	expect(got()).toStrictEqual([{ name: "Άδα" }, { name: "Ада" }]);
});
