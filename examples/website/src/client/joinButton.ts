import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

export function joinButton<M>(h: Html.H<M>, joining: boolean, pressed: M) {
	return Button(h, "Give me chalk").class("join").disabled(joining).on("click", pressed);
}
