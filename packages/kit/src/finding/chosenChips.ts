import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Combobox } from "effect/ui/kit";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import type { Heard } from "#finding/Heard.ts";
import type { Item } from "#finding/offered.ts";

type Parts = Pick<Component.Headless.Parts<typeof Combobox>, "chip" | "chipRemove">;

export function chosenChips(h: Html.H<Heard>, { chip, chipRemove }: Parts, chosen: readonly Item[]) {
	return chosen.map(({ label, value }) =>
		chip({ element: h.div.class("kit-badge").attr("data-variant", "secondary"), value }).children(
			label,
			chipRemove({ element: h.button.class("kit-search-remove").attr("aria-label", `Remove ${label}`), value }).children(XIcon(h)),
		),
	);
}
