import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface Nav<M, R> {
	readonly here: View.Content<M, R>;
	readonly own: View.Content<M, R>;
	readonly replay: { readonly isOn: boolean; readonly pressed: M };
}

export function nav<M, R>(h: Html.H<M>, { here, own, replay }: Nav<M, R>) {
	return h.nav(
		h.b("Platform"),
		here,
		h.a.class("link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
		Button(h, "Replay", { disabled: replay.isOn, variant: "ghost" }).class("link", "replays").on("click", replay.pressed),
		own,
	);
}
