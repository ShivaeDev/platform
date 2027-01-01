import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface BoardControls<M, R> {
	readonly peopleOnline: View.Content<M, R>;
	readonly replay: { readonly isOn: boolean; readonly onPress: M };
	readonly visitorTools: View.Content<M, R> | false;
}

// The bar at the top of the page. It starts with only the site's name and a link to the code. Once the visitor has found the secret, that the page is
// a live chalkboard, it also shows who is online, the replay of the last day, and the visitor’s own creature and tools.
export function topBar<M, R>(h: Html.H<M>, boardControls: BoardControls<M, R> | undefined) {
	return h.nav(
		h.b("Platform"),
		boardControls?.peopleOnline,
		h.a.class("top-bar-link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
		boardControls
			&& Button(h, "Replay", { disabled: boardControls.replay.isOn, variant: "ghost" })
				.class("top-bar-link", "replay-button")
				.on("click", boardControls.replay.onPress),
		boardControls?.visitorTools,
	);
}
