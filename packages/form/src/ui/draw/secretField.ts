import { EyeIcon } from "@shivaedev/icon/EyeIcon.ts";
import { EyeOffIcon } from "@shivaedev/icon/EyeOffIcon.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { InputBox } from "@shivaedev/kit/InputBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";

// While it is shown it is no password box. Then a phone would correct it, and a browser may send it away to check its spelling.
const UNREAD = { autocapitalize: "off", autocorrect: "off", spellcheck: "false" };

export function secretField(drawing: Drawing, drawable: Drawable, plan: Common & TextPlan) {
	const { drawn, form, h } = drawing;
	const {
		label,
		options: { autocomplete, enter, placeholder, sets },
		path,
	} = drawable;
	drawn.sendsMore ||= enter === "saves";
	const name = label.replace(/^\p{Lu}(?=\p{Ll})/u, (first) => first.toLowerCase());
	const [icon, says] = form.isSeen(path) ? [EyeOffIcon, `Hide ${name}`] : [EyeIcon, `Show ${name}`];
	return Field(h, titled(drawing, drawable), wordsOf(drawing, drawable), (attributes) =>
		h.div.class("kit-secret").children(
			form
				.input(InputBox(h), { path, plan, saves: enter === "saves", sets })
				.attrs({ ...UNREAD, placeholder, ...(autocomplete !== undefined && { autocomplete }), ...attributes }),
			form
				.eye(IconButton(h, says, { icon }), path)
				// A press would take the focus from the field, and with it the keyboard of a phone.
				.on("mousedown", () => undefined, { preventDefault: "always" }),
		),
	);
}
