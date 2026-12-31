import type { Html } from "effect/ui/html";

export function SettingsNote<M>(h: Html.H<M>) {
	return h.div.class("kit-settings-note");
}
