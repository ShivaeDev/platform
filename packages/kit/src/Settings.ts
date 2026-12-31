import type { Html } from "effect/ui/html";

export interface SettingsOptions {
	readonly title: string;
}

// Returns the place for the groups and notes, below the heading.
export function Settings<M>(h: Html.H<M>, { title }: SettingsOptions) {
	const id = h.id("settings", title);
	return h.div
		.class("kit-settings-content")
		.forward((content) =>
			h.section.class("kit-settings").attr("aria-labelledby", id).children(h.h2.class("kit-settings-title").attr("id", id).children(title), content),
		);
}
