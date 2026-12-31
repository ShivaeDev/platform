import type { Html } from "effect/ui/html";

export interface Opening<Msg> {
	readonly failed: boolean;
	readonly retry: Msg;
}

export function openingWords<Msg>(h: Html.H<Msg>, { failed, retry }: Opening<Msg>) {
	if (failed) {
		return h.main(h.p.attr("role", "alert").children("Something went wrong. Try again."), " ", h.button.on("click", retry).children("Retry"));
	}
	return h.p.attr("role", "status").children("Checking your session…");
}
