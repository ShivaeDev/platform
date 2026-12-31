import type { Html } from "effect/ui/html";
import { ChevronDownIcon } from "@shivaedev/icon/ChevronDownIcon.ts";

export function Select<M>(h: Html.H<M>) {
	return h.select.class("kit-input").forward((select) => h.div.class("kit-select").children(select, ChevronDownIcon(h)));
}
