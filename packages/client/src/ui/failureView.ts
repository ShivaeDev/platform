import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";

export interface CrashedPart<Msg> {
	readonly retry: Msg;
	// The retry reads the data again before it draws, because what crashed the part may still be what the browser remembers.
	readonly retrying: boolean;
}

// What stands in the place of a part of the app that crashed. `retry` draws that part again.
export type FailureView = <Msg>(h: Html.H<Msg>, crash: CrashedPart<Msg>) => View.Content<Msg>;

export const failureView: FailureView = (h, { retry, retrying }) =>
	h.main(
		h.p
			.attr("role", "alert")
			.children(UNEXPECTED_WORDING, " ", h.button.attr("type", "button").disabled(retrying).on("click", retry).children("Retry")),
	);
