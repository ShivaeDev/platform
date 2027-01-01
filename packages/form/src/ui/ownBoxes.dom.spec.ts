import { Schema } from "effect";
import { expect } from "vitest";
import { InputBox } from "@shivaedev/kit/InputBox.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Label = Schema.Struct({ colour: Schema.String.check(Schema.isPattern(/^#[\da-f]{6}$/u, { message: "Write it like #ff0000" })) });

forms.it(
	"a colour that she types into a box of the app's own stays there while it is only half written",
	[
		shows((server) => {
			const Form = form(server.saves(Label), (label, { save }) => [
				label.colour.draw("Colour", ({ attributes, h, set, texts }) =>
					InputBox(h)
						.attrs({ ...attributes, "aria-label": "Colour" })
						.value(texts[0] ?? "")
						.on("input", ({ value }) => set(value)),
				),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ focused, got, presses, types, value }) {
		yield* types("Colour", "#ff");
		expect(value({ label: "Colour" })).toBe("#ff");
		yield* presses("Save");
		expect(focused()).toBe("Colour: Write it like #ff0000");

		yield* types("Colour", "#ff0000");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ colour: "#ff0000" }]);
	},
);

const Line = Schema.Struct({ text: Schema.String.check(Schema.isNonEmpty({ message: "Write something or remove the line" })) });
const Release = Schema.Struct({ id: Schema.Number, lines: Schema.Array(Line) });

forms.it(
	"the lines of a changelog stay on the screen while she empties one to write it anew",
	[
		shows((server) => {
			const Form = form(server.saves(Release), (release, { save }) => [
				release.lines.draw("Lines", ({ h, set, value = [] }) =>
					h.div.children(
						value.map(({ text }, at) =>
							InputBox(h)
								.key(`${at}`)
								.attr("aria-label", `Line ${at + 1}`)
								.value(text)
								.on("input", (typed) => set(value.with(at, { text: typed.value }))),
						),
					),
				),
				save("Save"),
			]);
			return (h) => Form(h, { id: 1, lines: [{ text: "Faster" }, { text: "Fewer bugs" }] });
		}),
	],
	function* ({ got, presses, text, types, value }) {
		yield* types("Line 1", "");
		expect(value({ label: "Line 2" })).toBe("Fewer bugs");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(text()).toContain("Write something or remove the line");

		yield* types("Line 1", "Simpler");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: 1, lines: [{ text: "Simpler" }, { text: "Fewer bugs" }] }]);
	},
);
