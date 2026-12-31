import { form } from "@shivaedev/form/ui/form.ts";
import { EllipsisIcon } from "@shivaedev/icon/EllipsisIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { Menu } from "#Menu.ts";
import type { SaidView } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

export const Rename = form(api.household.rename, (household, { save }) => [household.name("Name"), save("Save")]);

// A list that shows the newest three.
function newest(has: (id: string) => boolean) {
	return has("new") ? ["new", "a", "b"] : ["a", "b", "c"];
}

export const editNote: SaidView = (h, has) =>
	h.ul(
		newest(has).map((id) =>
			h.li
				.key(id)
				.children(
					Dialog(h, "Edit note", { button: IconButton(h, "Edit", { icon: EllipsisIcon }) }, (close) =>
						Rename(h, { onEmit: { Saved: () => close }, props: { id, name: id } }),
					),
				),
		),
	);
export const renameInMenu: SaidView = (h, has) =>
	h.ul(
		newest(has).map((id) => {
			const rename = Dialog(h, "Rename", { button: Button(h, "Rename") }, (close) => [
				Rename(h, { onEmit: { Saved: () => close }, props: { id, name: id } }),
				Button(h, "Cancel").on("click", close),
			]);
			return h.li.key(id).children(Menu(h, { button: IconButton(h, `More about ${id}`, { icon: EllipsisIcon }) }, [rename]));
		}),
	);
