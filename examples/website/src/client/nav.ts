import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface Live<M, R> {
	readonly here: View.Content<M, R>;
	readonly own: View.Content<M, R>;
	readonly replay: { readonly isOn: boolean; readonly pressed: M };
}

// Before the secret is out there is nothing in it but the name and the code.
export function nav<M, R>(h: Html.H<M>, live: Live<M, R> | undefined) {
	return h.nav
		.class(live !== undefined && "live")
		.children(
			h.b("Platform"),
			live?.here,
			h.a.class("link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
			live && Button(h, "Replay", { disabled: live.replay.isOn, variant: "ghost" }).class("link", "replays").on("click", live.replay.pressed),
			live?.own,
		);
}
