import type { Html } from "effect/ui/html";
import { ChevronRightIcon } from "@shivaedev/icon/ChevronRightIcon.ts";
import type { Icon } from "#Icon.ts";
import { idOf } from "#naming/idOf.ts";
import type { Said } from "#Said.ts";

type Time<M> = Html.Element<M, never, Html.Events, HTMLTimeElement, "time">;

// A row is one button, so at its end stand words or a time, and nothing that somebody could press.
export interface RowWords<M> {
	readonly hint?: Said;
	readonly icon?: Icon | false | null | undefined;
	readonly value?: Said | Time<M>;
}

// The words alone name the row, and what stands beside them describes it, so a screen reader hears "Email" before the address.
export function rowWords<M>(h: Html.H<M>, words: string, { hint, icon, value }: RowWords<M>, leads: boolean) {
	const id = idOf(h, "row", words);
	return {
		attributes: { "aria-describedby": hint || value ? id : undefined, "aria-label": words },
		contents: [
			icon ? icon(h) : undefined,
			h.span
				.class("kit-list-words")
				.attr("id", id)
				.children(
					h.span(h.span.class("kit-list-label").attr("aria-hidden", "true").children(words), hint && h.span.class("kit-list-hint").children(hint)),
					value && h.span.class("kit-list-value").children(value),
				),
			leads && ChevronRightIcon(h),
		] as const,
	};
}
