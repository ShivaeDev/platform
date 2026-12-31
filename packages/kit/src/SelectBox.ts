import type { Html } from "effect/ui/html";
import { ChevronDownIcon } from "@shivaedev/icon/ChevronDownIcon.ts";

// The list alone, for a field that brings its own options.
export function SelectBox<M>(h: Html.H<M>) {
	return h.select.class("kit-input").forward((select) => h.div.class("kit-select").children(select, ChevronDownIcon(h)));
}
