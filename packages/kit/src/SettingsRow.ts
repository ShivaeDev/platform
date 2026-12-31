import type { Html } from "effect/ui/html";
import { ChevronRightIcon } from "@shivaedev/icon/ChevronRightIcon.ts";

export interface SettingsRowOptions {
	readonly destructive?: boolean | undefined;
	readonly detail?: string | undefined;
	readonly label: string;
	readonly value?: string | undefined;
}

// The label alone names the row, and what stands beside it describes it, so a screen reader hears "Email" before the address.
export function SettingsRow<M>(h: Html.H<M>, { destructive = false, detail, label, value }: SettingsRowOptions) {
	const id = h.id("setting", label);
	return h.button
		.class("kit-settings-row")
		.attrs({ "aria-describedby": id, "aria-label": label, "data-destructive": destructive ? "" : undefined, type: "button" })
		.children(
			h.span
				.class("kit-settings-words")
				.attr("id", id)
				.children(
					h.span(
						h.span.class("kit-settings-label").attr("aria-hidden", "true").children(label),
						detail !== undefined && h.span.class("kit-settings-detail").children(detail),
					),
					value !== undefined && h.span.class("kit-settings-value").children(value),
				),
			ChevronRightIcon(h),
		);
}
