import type { Html } from "effect/ui/html";

// The bottom bar of a phone: links and buttons, each with its icon and its words. In an installed app with the `tabBar` part of `native` the
// phone draws it instead.
export function TabBar<M>(h: Html.H<M>, words: string) {
	return h.nav.class("kit-tab-bar").attr("aria-label", words);
}
