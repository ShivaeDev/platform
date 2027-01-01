import { Html } from "effect/ui/html";
import { Heard } from "#finding/Heard.ts";
import { InputBox } from "#InputBox.ts";

export const Typing = Html.ref("Typing", "input");

interface Line {
	readonly attributes: Readonly<Record<string, string | undefined>>;
	readonly erases: boolean;
	// Enter would send the form around it with the old choice.
	readonly findsNothing: boolean;
}

// A phone's keyboard and an input method hold a word open, and Effect tells of it only at its end. In a sheet a tap arrives only as a click.
export function typedLine(h: Html.H<Heard>, { attributes, erases, findsNothing }: Line) {
	return InputBox(h)
		.ref(Typing)
		.attrs({ ...attributes, enterkeyhint: "done" })
		.on("click", Heard.Asked({ open: true }))
		.on("input", ({ composing, value }) => (composing ? Heard.Typed({ text: value }) : undefined))
		.on("keydown", ({ key }) => (key === "Enter" && findsNothing ? Heard.Ignored() : undefined), { preventDefault: true })
		.on("keyup", () => (erases ? Heard.Released() : undefined));
}
