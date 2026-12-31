import type { Html } from "effect/ui/html";

export function Skeleton<M>(h: Html.H<M>) {
	return h.div.class("kit-skeleton").attr("aria-hidden", "true");
}
