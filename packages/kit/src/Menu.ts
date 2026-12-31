import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { trusted } from "#adapters/trusted.ts";
import { contents } from "#contents.ts";
import { Holder } from "#holding/Holder.ts";
import { drawMenu } from "#menu/draw.ts";
import { namesOf, sharedIds } from "#menu/namesOf.ts";
import { type MenuItem, rowsOf } from "#menu/rowsOf.ts";
import { nameOf } from "#naming/nameOf.ts";
import { wordsOf } from "#naming/wordsOf.ts";
import type { Opener } from "#opening/Opener.ts";

export interface MenuOptions<B> {
	readonly button: B;
}

// tsc prints this name where a menu gets something else. A Dialog counts as its button.
type ButtonOrButtonLinkOrCheckboxOrHr<M> = (View.Content<M, unknown> & (MenuItem | View.PartTarget<"hr">)) | false | null | undefined;

// Returns its button, so whatever is chained onto a button still works.
export function Menu<M, RB, const C extends readonly (ButtonOrButtonLinkOrCheckboxOrHr<M> | readonly ButtonOrButtonLinkOrCheckboxOrHr<M>[])[]>(
	h: Html.H<M>,
	{ button }: MenuOptions<Opener<M, RB>>,
	holds: C,
): Opener<M, RB | View.Requirements<C[number]>> {
	const drawn = button.forward((opener) => {
		const rows = rowsOf<M>(holds.flat());
		const items = rows.filter((row) => row !== "line");
		const names = namesOf(items);
		const about = button.elementKey ?? sharedIds(items);
		const name = nameOf(h, {
			about,
			inside: () => items.map(({ inside }) => inside?.() ?? "").join(""),
			kind: "menu",
			said: "",
			words: wordsOf(opener),
		});
		return Holder(h, name, {
			control: (holding) => drawMenu(h, opener, { items, names, rows }, holding),
			panel: (opening) => items[names.indexOf(opening.item ?? "")]?.opens?.(opening) ?? contents(h),
		});
	});
	return trusted<Opener<M, RB | View.Requirements<C[number]>>>(drawn);
}
